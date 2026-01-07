import {
    ChatInputCommandInteraction,
    SlashCommandBuilder,
    PermissionFlagsBits,
    EmbedBuilder,
    ChannelType,
} from 'discord.js';
import { ILogger } from '@discord-analytics/shared';
import { BaseCommandHandler } from './BaseCommandHandler';
import { GuildRepository } from '../../repositories/GuildRepository';

/**
 * /config command - View and update bot configuration
 * Requires MANAGE_GUILD permission
 */
export class ConfigCommand extends BaseCommandHandler {
    private guildRepository: GuildRepository;

    data = new SlashCommandBuilder()
        .setName('config')
        .setDescription('View or update analytics bot configuration')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
        .addSubcommand((subcommand) =>
            subcommand
                .setName('view')
                .setDescription('View current configuration')
        )
        .addSubcommand((subcommand) =>
            subcommand
                .setName('messages')
                .setDescription('Toggle message tracking')
                .addBooleanOption((option) =>
                    option
                        .setName('enabled')
                        .setDescription('Enable or disable message tracking')
                        .setRequired(true)
                )
        )
        .addSubcommand((subcommand) =>
            subcommand
                .setName('voice')
                .setDescription('Toggle voice tracking')
                .addBooleanOption((option) =>
                    option
                        .setName('enabled')
                        .setDescription('Enable or disable voice tracking')
                        .setRequired(true)
                )
        )
        .addSubcommand((subcommand) =>
            subcommand
                .setName('exclude')
                .setDescription('Exclude a channel from tracking')
                .addChannelOption((option) =>
                    option
                        .setName('channel')
                        .setDescription('Channel to exclude')
                        .addChannelTypes(ChannelType.GuildText, ChannelType.GuildVoice)
                        .setRequired(true)
                )
        )
        .addSubcommand((subcommand) =>
            subcommand
                .setName('include')
                .setDescription('Include a previously excluded channel')
                .addChannelOption((option) =>
                    option
                        .setName('channel')
                        .setDescription('Channel to include')
                        .addChannelTypes(ChannelType.GuildText, ChannelType.GuildVoice)
                        .setRequired(true)
                )
        )
        .addSubcommand((subcommand) =>
            subcommand
                .setName('timezone')
                .setDescription('Set server timezone for reports')
                .addStringOption((option) =>
                    option
                        .setName('tz')
                        .setDescription('Timezone (e.g., America/New_York, Europe/London)')
                        .setRequired(true)
                )
        );

    constructor(logger: ILogger, guildRepository: GuildRepository) {
        super(logger);
        this.guildRepository = guildRepository;
    }

    protected async run(interaction: ChatInputCommandInteraction): Promise<void> {
        await interaction.deferReply({ ephemeral: true });

        const guild = interaction.guild;
        if (!guild) {
            await interaction.followUp({
                content: 'This command can only be used in a server.',
                ephemeral: true,
            });
            return;
        }

        const subcommand = interaction.options.getSubcommand();
        const guildData = await this.guildRepository.find(guild.id);

        if (!guildData) {
            await interaction.followUp({
                content: 'Please run `/setup` first to configure the bot.',
                ephemeral: true,
            });
            return;
        }

        switch (subcommand) {
            case 'view':
                await this.handleView(interaction, guildData.config);
                break;
            case 'messages':
                await this.handleMessages(interaction, guild.id);
                break;
            case 'voice':
                await this.handleVoice(interaction, guild.id);
                break;
            case 'exclude':
                await this.handleExclude(interaction, guild.id, guildData.config.excludedChannels);
                break;
            case 'include':
                await this.handleInclude(interaction, guild.id, guildData.config.excludedChannels);
                break;
            case 'timezone':
                await this.handleTimezone(interaction, guild.id);
                break;
        }
    }

    private async handleView(
        interaction: ChatInputCommandInteraction,
        config: { trackMessages: boolean; trackVoice: boolean; excludedChannels: string[]; timezone: string }
    ): Promise<void> {
        const excludedList = config.excludedChannels.length > 0
            ? config.excludedChannels.map((id) => `<#${id}>`).join(', ')
            : 'None';

        const embed = new EmbedBuilder()
            .setColor(0x5865F2)
            .setTitle('⚙️ Analytics Configuration')
            .addFields(
                { name: '📝 Message Tracking', value: config.trackMessages ? '✅ Enabled' : '❌ Disabled', inline: true },
                { name: '🎤 Voice Tracking', value: config.trackVoice ? '✅ Enabled' : '❌ Disabled', inline: true },
                { name: '🌍 Timezone', value: config.timezone, inline: true },
                { name: '🚫 Excluded Channels', value: excludedList }
            )
            .setTimestamp();

        await interaction.followUp({ embeds: [embed], ephemeral: true });
    }

    private async handleMessages(interaction: ChatInputCommandInteraction, guildId: string): Promise<void> {
        const enabled = interaction.options.getBoolean('enabled', true);

        await this.guildRepository.update(guildId, {
            'config.trackMessages': enabled,
        } as any);

        await interaction.followUp({
            content: `✅ Message tracking is now ${enabled ? 'enabled' : 'disabled'}.`,
            ephemeral: true,
        });
    }

    private async handleVoice(interaction: ChatInputCommandInteraction, guildId: string): Promise<void> {
        const enabled = interaction.options.getBoolean('enabled', true);

        await this.guildRepository.update(guildId, {
            'config.trackVoice': enabled,
        } as any);

        await interaction.followUp({
            content: `✅ Voice tracking is now ${enabled ? 'enabled' : 'disabled'}.`,
            ephemeral: true,
        });
    }

    private async handleExclude(
        interaction: ChatInputCommandInteraction,
        guildId: string,
        currentExcluded: string[]
    ): Promise<void> {
        const channel = interaction.options.getChannel('channel', true);

        if (currentExcluded.includes(channel.id)) {
            await interaction.followUp({
                content: `❌ <#${channel.id}> is already excluded.`,
                ephemeral: true,
            });
            return;
        }

        const newExcluded = [...currentExcluded, channel.id];
        await this.guildRepository.update(guildId, {
            'config.excludedChannels': newExcluded,
        } as any);

        await interaction.followUp({
            content: `✅ <#${channel.id}> is now excluded from tracking.`,
            ephemeral: true,
        });
    }

    private async handleInclude(
        interaction: ChatInputCommandInteraction,
        guildId: string,
        currentExcluded: string[]
    ): Promise<void> {
        const channel = interaction.options.getChannel('channel', true);

        if (!currentExcluded.includes(channel.id)) {
            await interaction.followUp({
                content: `❌ <#${channel.id}> is not excluded.`,
                ephemeral: true,
            });
            return;
        }

        const newExcluded = currentExcluded.filter((id) => id !== channel.id);
        await this.guildRepository.update(guildId, {
            'config.excludedChannels': newExcluded,
        } as any);

        await interaction.followUp({
            content: `✅ <#${channel.id}> is now included in tracking.`,
            ephemeral: true,
        });
    }

    private async handleTimezone(interaction: ChatInputCommandInteraction, guildId: string): Promise<void> {
        const timezone = interaction.options.getString('tz', true);

        // Basic timezone validation
        try {
            Intl.DateTimeFormat('en-US', { timeZone: timezone });
        } catch {
            await interaction.followUp({
                content: `❌ Invalid timezone: ${timezone}. Use formats like 'America/New_York' or 'Europe/London'.`,
                ephemeral: true,
            });
            return;
        }

        await this.guildRepository.update(guildId, {
            'config.timezone': timezone,
        } as any);

        await interaction.followUp({
            content: `✅ Timezone set to ${timezone}.`,
            ephemeral: true,
        });
    }
}
