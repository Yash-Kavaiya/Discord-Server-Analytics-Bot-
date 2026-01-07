import { GuildMember } from 'discord.js';
import { BaseEventHandler } from './BaseEventHandler';
import { ILogger, IMetricsCollector } from '@discord-analytics/shared';

interface MemberEventData {
  guildId: string;
  userId: string;
  username: string;
  joinedAt: Date;
  eventType: 'join' | 'leave';
}

/**
 * Handles member join/leave events
 * Single Responsibility: Only processes member-related events
 */
export class MemberEventHandler extends BaseEventHandler<GuildMember> {
  private metricsCollector: IMetricsCollector;
  private eventType: 'join' | 'leave';

  constructor(
    logger: ILogger,
    metricsCollector: IMetricsCollector,
    eventType: 'join' | 'leave'
  ) {
    super(logger);
    this.metricsCollector = metricsCollector;
    this.eventType = eventType;
  }

  /**
   * Validates if the member event should be tracked
   */
  validate(member: GuildMember): boolean {
    // Don't track bots
    if (member.user.bot) {
      return false;
    }

    return true;
  }

  /**
   * Transforms Discord member into event data
   */
  transform(member: GuildMember): MemberEventData {
    return {
      guildId: member.guild.id,
      userId: member.user.id,
      username: member.user.username,
      joinedAt: member.joinedAt || new Date(),
      eventType: this.eventType,
    };
  }

  /**
   * Processes the member event
   */
  protected async process(data: MemberEventData): Promise<void> {
    this.logger.info(`Member ${data.eventType}`, {
      guildId: data.guildId,
      userId: data.userId,
    });

    await this.metricsCollector.collect({
      type: data.eventType,
      ...data,
    });
  }
}
