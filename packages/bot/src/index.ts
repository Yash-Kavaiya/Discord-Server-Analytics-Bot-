import * as dotenv from 'dotenv';
import { BotClient } from './core/BotClient';
import { EventRouter } from './core/EventRouter';
import { Logger } from './core/Logger';
import { CommandRegistry } from './core/CommandRegistry';
import { FirebaseService } from './services/FirebaseService';
import { GuildRepository } from './repositories/GuildRepository';
import { MetricsCollector } from './collectors/MetricsCollector';
import {
  MessageEventHandler,
  MemberEventHandler,
  VoiceStateHandler,
  GuildEventHandler,
  ChannelEventHandler,
} from './handlers/events';
import {
  SetupCommand,
  DashboardCommand,
  ConfigCommand,
  StatsCommand,
} from './handlers/commands';
import { MetricsRepository } from './repositories/MetricsRepository';

/**
 * Main application entry point
 * Dependency Injection: All dependencies are created and injected here
 */
class BotApplication {
  private logger: Logger;
  private botClient: BotClient;
  private eventRouter: EventRouter;
  private firebaseService: FirebaseService;
  private metricsCollector: MetricsCollector;
  private guildRepository: GuildRepository;
  private metricsRepository: MetricsRepository;
  private commandRegistry: CommandRegistry | null = null;

  constructor() {
    // Load environment variables
    dotenv.config();

    // Initialize logger
    this.logger = new Logger('BotApp');

    // Initialize Firebase
    this.firebaseService = new FirebaseService(new Logger('Firebase'));
    const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
    this.firebaseService.initialize(serviceAccountPath);

    // Initialize services
    const db = this.firebaseService.getFirestore();
    this.metricsCollector = new MetricsCollector(db, new Logger('Metrics'));
    this.guildRepository = new GuildRepository(db, new Logger('GuildRepo'));
    this.metricsRepository = new MetricsRepository(db, new Logger('MetricsRepo'));

    // Initialize bot components
    this.botClient = new BotClient(new Logger('BotClient'));
    this.eventRouter = new EventRouter(new Logger('EventRouter'));

    // Register event handlers (Open/Closed Principle)
    this.registerEventHandlers(db);
  }

  /**
   * Registers all event handlers
   * Open/Closed Principle: Add new handlers without modifying existing code
   */
  private registerEventHandlers(db: FirebaseFirestore.Firestore): void {
    // Message events
    const messageHandler = new MessageEventHandler(
      new Logger('MessageHandler'),
      this.metricsCollector
    );
    this.eventRouter.registerHandler('messageCreate', messageHandler);

    // Member join events
    const memberJoinHandler = new MemberEventHandler(
      new Logger('MemberJoin'),
      this.metricsCollector,
      'join'
    );
    this.eventRouter.registerHandler('guildMemberAdd', memberJoinHandler);

    // Member leave events
    const memberLeaveHandler = new MemberEventHandler(
      new Logger('MemberLeave'),
      this.metricsCollector,
      'leave'
    );
    this.eventRouter.registerHandler('guildMemberRemove', memberLeaveHandler);

    // Voice state events
    const voiceHandler = new VoiceStateHandler(
      new Logger('VoiceHandler'),
      this.metricsCollector
    );
    this.eventRouter.registerHandler('voiceStateUpdate', voiceHandler);

    // Guild events (bot added/removed)
    const guildCreateHandler = new GuildEventHandler(
      new Logger('GuildCreate'),
      this.guildRepository,
      'create'
    );
    this.eventRouter.registerHandler('guildCreate', guildCreateHandler);

    const guildDeleteHandler = new GuildEventHandler(
      new Logger('GuildDelete'),
      this.guildRepository,
      'delete'
    );
    this.eventRouter.registerHandler('guildDelete', guildDeleteHandler);

    // Channel events
    const channelCreateHandler = new ChannelEventHandler(
      new Logger('ChannelCreate'),
      db,
      'create'
    );
    this.eventRouter.registerHandler('channelCreate', channelCreateHandler);

    const channelDeleteHandler = new ChannelEventHandler(
      new Logger('ChannelDelete'),
      db,
      'delete'
    );
    this.eventRouter.registerHandler('channelDelete', channelDeleteHandler);

    const channelUpdateHandler = new ChannelEventHandler(
      new Logger('ChannelUpdate'),
      db,
      'update'
    );
    this.eventRouter.registerHandler('channelUpdate', channelUpdateHandler);

    this.logger.info(
      `Registered ${this.eventRouter.getRegisteredEvents().length} event handlers`
    );
  }

  /**
   * Registers slash commands
   */
  private registerCommands(): void {
    const clientId = process.env.DISCORD_CLIENT_ID;
    const token = process.env.DISCORD_BOT_TOKEN;

    if (!clientId || !token) {
      this.logger.warn('DISCORD_CLIENT_ID not set, skipping command registration');
      return;
    }

    this.commandRegistry = new CommandRegistry(
      this.botClient.getClient(),
      clientId,
      token,
      new Logger('Commands')
    );

    // Register commands
    this.commandRegistry.registerCommand(
      new SetupCommand(new Logger('SetupCmd'), this.guildRepository)
    );
    this.commandRegistry.registerCommand(
      new DashboardCommand(new Logger('DashboardCmd'))
    );
    this.commandRegistry.registerCommand(
      new ConfigCommand(new Logger('ConfigCmd'), this.guildRepository)
    );
    this.commandRegistry.registerCommand(
      new StatsCommand(new Logger('StatsCmd'), this.metricsRepository, this.guildRepository)
    );

    this.logger.info(
      `Registered ${this.commandRegistry.getRegisteredCommands().length} slash commands`
    );
  }

  /**
   * Starts the bot application
   */
  async start(): Promise<void> {
    try {
      const token = process.env.DISCORD_BOT_TOKEN;
      if (!token) {
        throw new Error('DISCORD_BOT_TOKEN not found in environment variables');
      }

      // Attach event router to client
      this.eventRouter.attachToClient(this.botClient.getClient());

      // Register slash commands
      this.registerCommands();

      // Set up command interaction handler
      if (this.commandRegistry) {
        this.botClient.getClient().on('interactionCreate', async (interaction) => {
          if (!interaction.isChatInputCommand()) return;
          await this.commandRegistry!.handleInteraction(interaction);
        });
      }

      // Deploy commands when ready
      this.botClient.getClient().once('ready', async () => {
        this.logger.info('Bot is ready!', {
          tag: this.botClient.getClient().user?.tag,
          guilds: this.botClient.getClient().guilds.cache.size,
        });

        // Deploy commands to Discord
        if (this.commandRegistry) {
          try {
            await this.commandRegistry.deployCommands();
          } catch (error) {
            this.logger.error('Failed to deploy commands', error as Error);
          }
        }
      });

      // Connect to Discord
      await this.botClient.connect(token);

      this.logger.info('Bot application started successfully');
    } catch (error) {
      this.logger.error('Failed to start bot application', error as Error);
      process.exit(1);
    }
  }

  /**
   * Gracefully shuts down the bot
   */
  async shutdown(): Promise<void> {
    this.logger.info('Shutting down bot application...');

    // Flush any remaining metrics
    await this.metricsCollector.flush();
    this.metricsCollector.stopAutoFlush();

    // Disconnect from Discord
    await this.botClient.disconnect();

    this.logger.info('Bot application shut down successfully');
    process.exit(0);
  }
}

// Create and start the application
const app = new BotApplication();

// Handle graceful shutdown
process.on('SIGINT', () => app.shutdown());
process.on('SIGTERM', () => app.shutdown());

// Start the bot
app.start();

