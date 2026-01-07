import { Firestore } from 'firebase-admin/firestore';
import { Guild, ILogger } from '@discord-analytics/shared';
import { FirestoreRepository } from './FirestoreRepository';

/**
 * Repository for Guild data
 * Single Responsibility: Guild-specific data operations
 */
export class GuildRepository extends FirestoreRepository<Guild> {
  constructor(db: Firestore, logger: ILogger) {
    super(db, 'guilds', logger);
  }

  /**
   * Finds a guild by ID or creates a default one
   */
  async findOrCreate(guildId: string, defaultData: Partial<Guild>): Promise<Guild> {
    const existing = await this.find(guildId);
    if (existing) {
      return existing;
    }

    const newGuild: Guild = {
      id: guildId,
      name: defaultData.name || '',
      icon: defaultData.icon || null,
      ownerId: defaultData.ownerId || '',
      botJoinedAt: new Date(),
      config: {
        trackMessages: true,
        trackVoice: true,
        excludedChannels: [],
        timezone: 'UTC',
      },
      currentMetrics: {
        totalMembers: 0,
        onlineMembers: 0,
        lastUpdated: new Date(),
      },
    };

    await this.save(guildId, newGuild);
    this.logger.info(`Created new guild record: ${guildId}`);
    return newGuild;
  }

  /**
   * Updates current metrics for a guild
   */
  async updateMetrics(
    guildId: string,
    metrics: { totalMembers?: number; onlineMembers?: number }
  ): Promise<void> {
    await this.update(guildId, {
      currentMetrics: {
        ...metrics,
        lastUpdated: new Date(),
      } as any,
    });
  }
}
