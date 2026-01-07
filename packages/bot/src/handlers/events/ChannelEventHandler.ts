import { GuildChannel, NonThreadGuildBasedChannel } from 'discord.js';
import { BaseEventHandler } from './BaseEventHandler';
import { ILogger } from '@discord-analytics/shared';
import { Firestore } from 'firebase-admin/firestore';

interface ChannelEventData {
    guildId: string;
    channelId: string;
    name: string;
    type: string;
    eventType: 'create' | 'delete' | 'update';
    timestamp: Date;
}

/**
 * Handles channel create/delete/update events
 * Single Responsibility: Only processes channel lifecycle events
 */
export class ChannelEventHandler extends BaseEventHandler<NonThreadGuildBasedChannel> {
    private db: Firestore;
    private eventType: 'create' | 'delete' | 'update';

    constructor(
        logger: ILogger,
        db: Firestore,
        eventType: 'create' | 'delete' | 'update'
    ) {
        super(logger);
        this.db = db;
        this.eventType = eventType;
    }

    /**
     * Validates if the channel event should be processed
     */
    validate(channel: NonThreadGuildBasedChannel): boolean {
        // Only track guild channels
        return channel.guild != null;
    }

    /**
     * Transforms Discord channel into event data
     */
    transform(channel: NonThreadGuildBasedChannel): ChannelEventData {
        return {
            guildId: channel.guild.id,
            channelId: channel.id,
            name: channel.name,
            type: this.getChannelTypeName(channel.type),
            eventType: this.eventType,
            timestamp: new Date(),
        };
    }

    /**
     * Processes the channel event
     */
    protected async process(data: ChannelEventData): Promise<void> {
        const channelRef = this.db
            .collection('guilds')
            .doc(data.guildId)
            .collection('channels')
            .doc(data.channelId);

        if (data.eventType === 'create') {
            this.logger.debug('Channel created', {
                guildId: data.guildId,
                channelId: data.channelId,
                name: data.name,
            });

            await channelRef.set({
                name: data.name,
                type: data.type,
                totalMessages: 0,
                lastActivity: data.timestamp,
                createdAt: data.timestamp,
            });

        } else if (data.eventType === 'update') {
            this.logger.debug('Channel updated', {
                guildId: data.guildId,
                channelId: data.channelId,
                name: data.name,
            });

            await channelRef.update({
                name: data.name,
                type: data.type,
                updatedAt: data.timestamp,
            });

        } else if (data.eventType === 'delete') {
            this.logger.debug('Channel deleted', {
                guildId: data.guildId,
                channelId: data.channelId,
                name: data.name,
            });

            // Mark as deleted but keep for historical data
            await channelRef.update({
                deletedAt: data.timestamp,
                isDeleted: true,
            });
        }
    }

    /**
     * Converts Discord.js channel type to readable string
     */
    private getChannelTypeName(type: number): string {
        const typeMap: Record<number, string> = {
            0: 'text',
            2: 'voice',
            4: 'category',
            5: 'announcement',
            10: 'announcement_thread',
            11: 'public_thread',
            12: 'private_thread',
            13: 'stage',
            15: 'forum',
            16: 'media',
        };
        return typeMap[type] || 'unknown';
    }
}
