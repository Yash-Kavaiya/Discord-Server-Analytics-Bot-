import { Guild as DiscordGuild } from 'discord.js';
import { BaseEventHandler } from './BaseEventHandler';
import { ILogger, Guild } from '@discord-analytics/shared';
import { GuildRepository } from '../../repositories/GuildRepository';

interface GuildEventData {
    guildId: string;
    name: string;
    icon: string | null;
    ownerId: string;
    memberCount: number;
    eventType: 'create' | 'delete';
    timestamp: Date;
}

/**
 * Handles guild create/delete events (bot added/removed from server)
 * Single Responsibility: Only processes guild lifecycle events
 */
export class GuildEventHandler extends BaseEventHandler<DiscordGuild> {
    private guildRepository: GuildRepository;
    private eventType: 'create' | 'delete';

    constructor(
        logger: ILogger,
        guildRepository: GuildRepository,
        eventType: 'create' | 'delete'
    ) {
        super(logger);
        this.guildRepository = guildRepository;
        this.eventType = eventType;
    }

    /**
     * Validates if the guild event should be processed
     */
    validate(guild: DiscordGuild): boolean {
        // Always process guild events
        return guild.id != null;
    }

    /**
     * Transforms Discord guild into event data
     */
    transform(guild: DiscordGuild): GuildEventData {
        return {
            guildId: guild.id,
            name: guild.name,
            icon: guild.iconURL(),
            ownerId: guild.ownerId,
            memberCount: guild.memberCount,
            eventType: this.eventType,
            timestamp: new Date(),
        };
    }

    /**
     * Processes the guild event
     */
    protected async process(data: GuildEventData): Promise<void> {
        if (data.eventType === 'create') {
            // Bot was added to a new server
            this.logger.info('Bot added to guild', {
                guildId: data.guildId,
                name: data.name,
                memberCount: data.memberCount,
            });

            // Create or update guild record
            await this.guildRepository.findOrCreate(data.guildId, {
                name: data.name,
                icon: data.icon,
                ownerId: data.ownerId,
            });

            // Update initial metrics
            await this.guildRepository.updateMetrics(data.guildId, {
                totalMembers: data.memberCount,
            });

        } else if (data.eventType === 'delete') {
            // Bot was removed from server
            this.logger.info('Bot removed from guild', {
                guildId: data.guildId,
                name: data.name,
            });

            // Mark guild as inactive (don't delete data for potential re-add)
            await this.guildRepository.update(data.guildId, {
                config: {
                    trackMessages: false,
                    trackVoice: false,
                    excludedChannels: [],
                    timezone: 'UTC',
                },
            } as Partial<Guild>);
        }
    }
}
