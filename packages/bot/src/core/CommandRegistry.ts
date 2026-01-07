import {
    Client,
    ChatInputCommandInteraction,
    REST,
    Routes,
} from 'discord.js';
import { ILogger } from '@discord-analytics/shared';
import { ICommandHandler } from '../handlers/commands/BaseCommandHandler';

/**
 * Manages slash command registration and routing
 * Single Responsibility: Command deployment and interaction routing
 */
export class CommandRegistry {
    private commands: Map<string, ICommandHandler> = new Map();
    private client: Client;
    private clientId: string;
    private token: string;
    private logger: ILogger;

    constructor(client: Client, clientId: string, token: string, logger: ILogger) {
        this.client = client;
        this.clientId = clientId;
        this.token = token;
        this.logger = logger;
    }

    /**
     * Registers a command handler
     */
    registerCommand(handler: ICommandHandler): void {
        const name = handler.data.name;
        this.commands.set(name, handler);
        this.logger.info(`Registered command: ${name}`);
    }

    /**
     * Deploys all registered commands to Discord API
     */
    async deployCommands(): Promise<void> {
        const rest = new REST({ version: '10' }).setToken(this.token);

        const commandData = Array.from(this.commands.values()).map((cmd) => cmd.data.toJSON());

        try {
            this.logger.info(`Deploying ${commandData.length} application commands...`);

            // Deploy globally (or use guild-specific for testing)
            await rest.put(
                Routes.applicationCommands(this.clientId),
                { body: commandData }
            );

            this.logger.info('Successfully deployed application commands');
        } catch (error) {
            this.logger.error('Failed to deploy commands', error as Error);
            throw error;
        }
    }

    /**
     * Deploys commands to a specific guild (for testing)
     */
    async deployCommandsToGuild(guildId: string): Promise<void> {
        const rest = new REST({ version: '10' }).setToken(this.token);

        const commandData = Array.from(this.commands.values()).map((cmd) => cmd.data.toJSON());

        try {
            this.logger.info(`Deploying ${commandData.length} commands to guild ${guildId}...`);

            await rest.put(
                Routes.applicationGuildCommands(this.clientId, guildId),
                { body: commandData }
            );

            this.logger.info(`Successfully deployed commands to guild ${guildId}`);
        } catch (error) {
            this.logger.error('Failed to deploy guild commands', error as Error);
            throw error;
        }
    }

    /**
     * Handles incoming command interactions
     */
    async handleInteraction(interaction: ChatInputCommandInteraction): Promise<void> {
        const commandName = interaction.commandName;
        const handler = this.commands.get(commandName);

        if (!handler) {
            this.logger.warn(`No handler found for command: ${commandName}`);
            await interaction.reply({
                content: 'Unknown command.',
                ephemeral: true,
            });
            return;
        }

        await handler.execute(interaction);
    }

    /**
     * Gets all registered command names
     */
    getRegisteredCommands(): string[] {
        return Array.from(this.commands.keys());
    }
}
