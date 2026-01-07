import {
    ChatInputCommandInteraction,
    SlashCommandBuilder,
    SlashCommandOptionsOnlyBuilder,
    SlashCommandSubcommandsOnlyBuilder,
} from 'discord.js';
import { ILogger } from '@discord-analytics/shared';

/**
 * Interface for slash command handlers
 */
export interface ICommandHandler {
    /**
     * Command definition for Discord API
     */
    data: SlashCommandBuilder | SlashCommandOptionsOnlyBuilder | SlashCommandSubcommandsOnlyBuilder;

    /**
     * Execute the command
     */
    execute(interaction: ChatInputCommandInteraction): Promise<void>;
}

/**
 * Abstract base class for command handlers
 * Implements Template Method pattern
 */
export abstract class BaseCommandHandler implements ICommandHandler {
    protected logger: ILogger;
    abstract data: SlashCommandBuilder | SlashCommandOptionsOnlyBuilder | SlashCommandSubcommandsOnlyBuilder;

    constructor(logger: ILogger) {
        this.logger = logger;
    }

    /**
     * Execute the command with error handling
     */
    async execute(interaction: ChatInputCommandInteraction): Promise<void> {
        try {
            this.logger.info(`Executing command: ${interaction.commandName}`, {
                guildId: interaction.guildId,
                userId: interaction.user.id,
            });

            await this.run(interaction);
        } catch (error) {
            this.logger.error(
                `Error executing command: ${interaction.commandName}`,
                error as Error
            );

            const errorMessage = 'An error occurred while executing this command.';

            if (interaction.deferred || interaction.replied) {
                await interaction.followUp({ content: errorMessage, ephemeral: true });
            } else {
                await interaction.reply({ content: errorMessage, ephemeral: true });
            }
        }
    }

    /**
     * Command implementation to be overridden by subclasses
     */
    protected abstract run(interaction: ChatInputCommandInteraction): Promise<void>;
}
