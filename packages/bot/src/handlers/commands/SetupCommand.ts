import {
    ChatInputCommandInteraction,
    SlashCommandBuilder,
    PermissionFlagsBits,
    EmbedBuilder,
} from 'discord.js';
import { ILogger } from '@discord-analytics/shared';
import { BaseCommandHandler } from './BaseCommandHandler';
import { GuildRepository } from '../../repositories/GuildRepository';

/**
 * /setup command - Initial bot setup for server
 * Requires ADMINISTRATOR or MANAGE_GUILD permission
 */
export class SetupCommand extends BaseCommandHandler {
    private guildRepository: GuildRepository;

    data = new SlashCommandBuilder()
        .setName('setup')
        .setDescription('Set up the Discord Analytics Bot for this server')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild);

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

        // Create or update guild record
        const guildData = await this.guildRepository.findOrCreate(guild.id, {
            name: guild.name,
            icon: guild.iconURL(),
            ownerId: guild.ownerId,
        });

        // Update member count
        await this.guildRepository.updateMetrics(guild.id, {
            totalMembers: guild.memberCount,
        });

        const embed = new EmbedBuilder()
            .setColor(0x5865F2) // Discord blurple
            .setTitle('✅ Discord Analytics Bot Setup Complete!')
            .setDescription('Your server is now being tracked for analytics.')
            .addFields(
                {
                    name: '📊 What We Track',
                    value: [
                        '• Message activity (count only, no content)',
                        '• Member joins and leaves',
                        '• Voice channel usage',
                        '• Channel activity',
                    ].join('\n'),
                },
                {
                    name: '🔒 Privacy',
                    value: 'We only collect aggregate metrics. No message content is stored.',
                },
                {
                    name: '⚙️ Configuration',
                    value: 'Use `/config` to customize tracking settings.',
                },
                {
                    name: '📈 Dashboard',
                    value: 'Use `/dashboard` to get a link to your analytics dashboard.',
                }
            )
            .setFooter({ text: `Server ID: ${guild.id}` })
            .setTimestamp();

        await interaction.followUp({ embeds: [embed], ephemeral: true });

        this.logger.info('Setup completed for guild', { guildId: guild.id });
    }
}
