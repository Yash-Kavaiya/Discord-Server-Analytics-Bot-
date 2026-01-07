import { Client, GatewayIntentBits, Partials } from 'discord.js';
import { ILogger } from '@discord-analytics/shared';

/**
 * Discord.js client wrapper
 * Single Responsibility: Manages Discord client lifecycle
 */
export class BotClient {
  private client: Client;
  private logger: ILogger;

  constructor(logger: ILogger) {
    this.logger = logger;
    this.client = new Client({
      intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.GuildVoiceStates,
        GatewayIntentBits.MessageContent,
      ],
      partials: [Partials.Channel, Partials.Message, Partials.GuildMember],
    });

    this.setupErrorHandlers();
  }

  /**
   * Gets the Discord.js client instance
   */
  getClient(): Client {
    return this.client;
  }

  /**
   * Connects to Discord
   */
  async connect(token: string): Promise<void> {
    try {
      await this.client.login(token);
      this.logger.info('Bot connected to Discord', {
        tag: this.client.user?.tag,
        guilds: this.client.guilds.cache.size,
      });
    } catch (error) {
      this.logger.error('Failed to connect to Discord', error as Error);
      throw error;
    }
  }

  /**
   * Disconnects from Discord
   */
  async disconnect(): Promise<void> {
    this.client.destroy();
    this.logger.info('Bot disconnected from Discord');
  }

  /**
   * Sets up error handlers
   */
  private setupErrorHandlers(): void {
    this.client.on('error', (error) => {
      this.logger.error('Discord client error', error);
    });

    this.client.on('warn', (warning) => {
      this.logger.warn('Discord client warning', { warning });
    });
  }
}
