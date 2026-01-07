import { Message } from 'discord.js';
import { BaseEventHandler } from './BaseEventHandler';
import { ILogger, IMetricsCollector } from '@discord-analytics/shared';

interface MessageEventData {
  guildId: string;
  channelId: string;
  userId: string;
  timestamp: Date;
}

/**
 * Handles message events
 * Single Responsibility: Only processes message-related events
 * Dependency Injection: Receives dependencies through constructor
 */
export class MessageEventHandler extends BaseEventHandler<Message> {
  private metricsCollector: IMetricsCollector;

  constructor(logger: ILogger, metricsCollector: IMetricsCollector) {
    super(logger);
    this.metricsCollector = metricsCollector;
  }

  /**
   * Validates if the message should be tracked
   */
  validate(message: Message): boolean {
    // Don't track bot messages
    if (message.author.bot) {
      return false;
    }

    // Must be in a guild
    if (!message.guild) {
      return false;
    }

    return true;
  }

  /**
   * Transforms Discord message into event data
   */
  transform(message: Message): MessageEventData {
    return {
      guildId: message.guild!.id,
      channelId: message.channel.id,
      userId: message.author.id,
      timestamp: message.createdAt,
    };
  }

  /**
   * Processes the message event
   */
  protected async process(data: MessageEventData): Promise<void> {
    this.logger.debug('Processing message event', data);
    await this.metricsCollector.collect({
      type: 'message',
      ...data,
    });
  }
}
