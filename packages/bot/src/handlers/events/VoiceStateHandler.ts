import { VoiceState } from 'discord.js';
import { BaseEventHandler } from './BaseEventHandler';
import { ILogger, IMetricsCollector } from '@discord-analytics/shared';

interface VoiceEventData {
    guildId: string;
    userId: string;
    channelId: string | null;
    previousChannelId: string | null;
    eventType: 'join' | 'leave' | 'switch';
    timestamp: Date;
}

/**
 * Handles voice state update events
 * Single Responsibility: Only processes voice channel activity
 */
export class VoiceStateHandler extends BaseEventHandler<[VoiceState, VoiceState]> {
    private metricsCollector: IMetricsCollector;
    private voiceSessions: Map<string, { channelId: string; startTime: Date }> = new Map();

    constructor(logger: ILogger, metricsCollector: IMetricsCollector) {
        super(logger);
        this.metricsCollector = metricsCollector;
    }

    /**
     * Validates if the voice state should be tracked
     */
    validate([oldState, newState]: [VoiceState, VoiceState]): boolean {
        // Don't track bots
        if (oldState.member?.user.bot || newState.member?.user.bot) {
            return false;
        }

        // Must have some change in channel
        if (oldState.channelId === newState.channelId) {
            return false;
        }

        return true;
    }

    /**
     * Transforms Discord voice state into event data
     */
    transform([oldState, newState]: [VoiceState, VoiceState]): VoiceEventData {
        let eventType: 'join' | 'leave' | 'switch';

        if (!oldState.channelId && newState.channelId) {
            eventType = 'join';
        } else if (oldState.channelId && !newState.channelId) {
            eventType = 'leave';
        } else {
            eventType = 'switch';
        }

        return {
            guildId: newState.guild.id,
            userId: newState.member?.user.id || oldState.member?.user.id || '',
            channelId: newState.channelId,
            previousChannelId: oldState.channelId,
            eventType,
            timestamp: new Date(),
        };
    }

    /**
     * Processes the voice event and tracks session duration
     */
    protected async process(data: VoiceEventData): Promise<void> {
        const sessionKey = `${data.guildId}:${data.userId}`;

        if (data.eventType === 'join') {
            // Start tracking voice session
            this.voiceSessions.set(sessionKey, {
                channelId: data.channelId!,
                startTime: data.timestamp,
            });

            this.logger.debug('Voice session started', {
                guildId: data.guildId,
                userId: data.userId,
                channelId: data.channelId,
            });
        } else if (data.eventType === 'leave') {
            // Calculate session duration and record
            const session = this.voiceSessions.get(sessionKey);
            if (session) {
                const durationMinutes = Math.floor(
                    (data.timestamp.getTime() - session.startTime.getTime()) / 60000
                );

                await this.metricsCollector.collect({
                    type: 'voice',
                    guildId: data.guildId,
                    userId: data.userId,
                    channelId: session.channelId,
                    durationMinutes,
                    timestamp: data.timestamp,
                });

                this.voiceSessions.delete(sessionKey);

                this.logger.debug('Voice session ended', {
                    guildId: data.guildId,
                    userId: data.userId,
                    durationMinutes,
                });
            }
        } else if (data.eventType === 'switch') {
            // End previous session and start new one
            const session = this.voiceSessions.get(sessionKey);
            if (session) {
                const durationMinutes = Math.floor(
                    (data.timestamp.getTime() - session.startTime.getTime()) / 60000
                );

                await this.metricsCollector.collect({
                    type: 'voice',
                    guildId: data.guildId,
                    userId: data.userId,
                    channelId: session.channelId,
                    durationMinutes,
                    timestamp: data.timestamp,
                });
            }

            // Start new session
            this.voiceSessions.set(sessionKey, {
                channelId: data.channelId!,
                startTime: data.timestamp,
            });

            this.logger.debug('Voice channel switched', {
                guildId: data.guildId,
                userId: data.userId,
                from: data.previousChannelId,
                to: data.channelId,
            });
        }
    }

    /**
     * Gets active voice sessions (for debugging/stats)
     */
    getActiveSessionCount(): number {
        return this.voiceSessions.size;
    }
}
