import {
    ChatInputCommandInteraction,
    SlashCommandBuilder,
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
} from 'discord.js';
import { ILogger } from '@discord-analytics/shared';
import { BaseCommandHandler } from './BaseCommandHandler';

/**
 * /dashboard command - Get link to web dashboard
 */
export class DashboardCommand extends BaseCommandHandler {
    private dashboardBaseUrl: string;

    data = new SlashCommandBuilder()
        .setName('dashboard')
        .setDescription('Get a link to your server analytics dashboard');

    constructor(logger: ILogger, dashboardBaseUrl?: string) {
        super(logger);
        this.dashboardBaseUrl = dashboardBaseUrl || process.env.DASHBOARD_URL || 'https://your-dashboard.com';
    }

    protected async run(interaction: ChatInputCommandInteraction): Promise<void> {
        const guild = interaction.guild;
        if (!guild) {
            await interaction.reply({
                content: 'This command can only be used in a server.',
                ephemeral: true,
            });
            return;
        }

        const dashboardUrl = `${this.dashboardBaseUrl}/dashboard/${guild.id}`;

        const embed = new EmbedBuilder()
            .setColor(0x5865F2)
            .setTitle('📊 Server Analytics Dashboard')
            .setDescription(`View detailed analytics for **${guild.name}**`)
            .addFields(
                {
                    name: '📈 Available Metrics',
                    value: [
                        '• Member growth & retention',
                        '• Message activity trends',
                        '• Channel engagement',
                        '• Voice channel usage',
                        '• Peak activity hours',
                    ].join('\n'),
                },
                {
                    name: '🔐 Access',
                    value: 'Only server admins and managers can view the dashboard.',
                }
            )
            .setThumbnail(guild.iconURL() || '')
            .setFooter({ text: 'Login with Discord to access your dashboard' })
            .setTimestamp();

        const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
            new ButtonBuilder()
                .setLabel('Open Dashboard')
                .setStyle(ButtonStyle.Link)
                .setURL(dashboardUrl)
                .setEmoji('📊')
        );

        await interaction.reply({
            embeds: [embed],
            components: [row],
            ephemeral: true,
        });
    }
}
