import {
    ChatInputCommandInteraction,
    SlashCommandBuilder,
    PermissionFlagsBits,
    EmbedBuilder,
} from 'discord.js';
import { ILogger } from '@discord-analytics/shared';
import { BaseCommandHandler } from './BaseCommandHandler';
import { MetricsRepository } from '../../repositories/MetricsRepository';
import { GuildRepository } from '../../repositories/GuildRepository';

/**
 * /stats command - Quick server analytics
 */
export class StatsCommand extends BaseCommandHandler {
    private metricsRepo: MetricsRepository;
    private guildRepo: GuildRepository;

    data = new SlashCommandBuilder()
        .setName('stats')
        .setDescription('Quick server analytics')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
        .addSubcommand(sub =>
            sub.setName('summary').setDescription('Today\'s activity summary'))
        .addSubcommand(sub =>
            sub.setName('activity').setDescription('Message activity trend (last 7 days)'));

    constructor(logger: ILogger, metricsRepo: MetricsRepository, guildRepo: GuildRepository) {
        super(logger);
        this.metricsRepo = metricsRepo;
        this.guildRepo = guildRepo;
    }

    protected async run(interaction: ChatInputCommandInteraction): Promise<void> {
        await interaction.deferReply({ ephemeral: true });

        const guild = interaction.guild;
        if (!guild) return;

        const subcommand = interaction.options.getSubcommand();

        if (subcommand === 'summary') {
            await this.handleSummary(interaction, guild.id);
        } else if (subcommand === 'activity') {
            await this.handleActivity(interaction, guild.id);
        }
    }

    private async handleSummary(interaction: ChatInputCommandInteraction, guildId: string): Promise<void> {
        const guildData = await this.guildRepo.find(guildId);
        const todayStats = await this.metricsRepo.getTodayMetrics(guildId);

        const embed = new EmbedBuilder()
            .setColor(0x5865F2)
            .setTitle('📊 Server Stats Summary')
            .setDescription(`Quick overview for **${interaction.guild?.name}**`)
            .addFields(
                {
                    name: '👥 Members',
                    value: `Total: \`${guildData?.currentMetrics?.totalMembers || interaction.guild?.memberCount}\`\nNew Today: \`+${todayStats?.joins || 0}\`\nLeaves Today: \`-${todayStats?.leaves || 0}\``,
                    inline: true
                },
                {
                    name: '💬 Messaging',
                    value: `Messages Today: \`${todayStats?.messages || 0}\`\nActive Users: \`${todayStats?.activeMembers || 0}\``,
                    inline: true
                },
                {
                    name: '🎤 Voice',
                    value: `Minutes Today: \`${todayStats?.voiceMinutes || 0}\``,
                    inline: true
                }
            )
            .setFooter({ text: 'Detailed analytics available on the web dashboard (/dashboard)' })
            .setTimestamp();

        await interaction.followUp({ embeds: [embed], ephemeral: true });
    }

    private async handleActivity(interaction: ChatInputCommandInteraction, guildId: string): Promise<void> {
        const dailyStats = await this.metricsRepo.getDailyMetrics(guildId, 7);

        if (dailyStats.length === 0) {
            await interaction.followUp({
                content: '❌ Not enough data yet to show trends. Check back tomorrow!',
                ephemeral: true
            });
            return;
        }

        // Create a simple bar chart using emojis
        const maxMessages = Math.max(...dailyStats.map(d => d.messages || 0), 1);
        const barChart = dailyStats.map(day => {
            const date = day.date.split('-').slice(1).join('/'); // MM/DD
            const barLength = Math.round(((day.messages || 0) / maxMessages) * 10);
            const bar = '🟦'.repeat(barLength) + '⬜'.repeat(10 - barLength);
            return `\`${date}\` ${bar} \`${day.messages || 0}\``;
        }).join('\n');

        const embed = new EmbedBuilder()
            .setColor(0x5865F2)
            .setTitle('📈 7-Day Message Activity')
            .setDescription(barChart)
            .setFooter({ text: 'Trend for the last 7 days' })
            .setTimestamp();

        await interaction.followUp({ embeds: [embed], ephemeral: true });
    }
}
