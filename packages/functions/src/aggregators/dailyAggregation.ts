import { onSchedule } from 'firebase-functions/v2/scheduler';
import * as admin from 'firebase-admin';
import * as logger from 'firebase-functions/logger';

const db = admin.firestore();

interface HourlyMetrics {
    guildId: string;
    hour: admin.firestore.Timestamp;
    messages?: number;
    activeMembers?: number;
    joins?: number;
    leaves?: number;
    voiceMinutes?: number;
}

interface DailyMetrics {
    guildId: string;
    date: string;
    messages: number;
    activeMembers: number;
    joins: number;
    leaves: number;
    voiceMinutes: number;
    topChannels: Array<{ channelId: string; messages: number }>;
    createdAt: admin.firestore.Timestamp;
}

/**
 * Daily Aggregation Function
 * Runs at midnight UTC every day
 * Aggregates hourly metrics into daily summaries
 */
export const dailyAggregation = onSchedule({
    schedule: '0 0 * * *', // Midnight UTC
    timeZone: 'UTC',
    retryCount: 3,
}, async (event) => {
    logger.info('Starting daily aggregation', { scheduleTime: event.scheduleTime });

    const yesterday = new Date();
    yesterday.setUTCDate(yesterday.getUTCDate() - 1);
    const dateStr = yesterday.toISOString().split('T')[0]; // YYYY-MM-DD

    // Get all guilds
    const guildsSnapshot = await db.collection('guilds').get();

    let processedCount = 0;
    let errorCount = 0;

    for (const guildDoc of guildsSnapshot.docs) {
        try {
            await aggregateGuildDaily(guildDoc.id, dateStr, yesterday);
            processedCount++;
        } catch (error) {
            logger.error(`Failed to aggregate guild ${guildDoc.id}`, { error });
            errorCount++;
        }
    }

    logger.info('Daily aggregation complete', {
        processedGuilds: processedCount,
        errors: errorCount,
        date: dateStr,
    });
});

/**
 * Aggregates hourly metrics for a single guild into daily summary
 */
export async function aggregateGuildDaily(
    guildId: string,
    dateStr: string,
    date: Date
): Promise<void> {
    // Calculate the start and end of the day
    const startOfDay = new Date(date);
    startOfDay.setUTCHours(0, 0, 0, 0);

    const endOfDay = new Date(date);
    endOfDay.setUTCHours(23, 59, 59, 999);

    // Query hourly metrics for this guild on this date
    const hourlySnapshot = await db
        .collection('guilds')
        .doc(guildId)
        .collection('metrics_hourly')
        .where('hour', '>=', admin.firestore.Timestamp.fromDate(startOfDay))
        .where('hour', '<=', admin.firestore.Timestamp.fromDate(endOfDay))
        .get();

    if (hourlySnapshot.empty) {
        logger.debug(`No hourly metrics for guild ${guildId} on ${dateStr}`);
        return;
    }

    // Aggregate metrics
    let totalMessages = 0;
    let totalJoins = 0;
    let totalLeaves = 0;
    let totalVoiceMinutes = 0;
    let totalActiveMembers = 0;

    for (const doc of hourlySnapshot.docs) {
        const data = doc.data() as HourlyMetrics;
        totalMessages += data.messages || 0;
        totalJoins += data.joins || 0;
        totalLeaves += data.leaves || 0;
        totalVoiceMinutes += data.voiceMinutes || 0;
        totalActiveMembers += data.activeMembers || 0;
    }

    // Get top channels (from channel collection)
    const channelsSnapshot = await db
        .collection('guilds')
        .doc(guildId)
        .collection('channels')
        .orderBy('totalMessages', 'desc')
        .limit(5)
        .get();

    const topChannels = channelsSnapshot.docs.map((doc) => ({
        channelId: doc.id,
        messages: doc.data().totalMessages || 0,
    }));

    // Write daily summary
    const dailyMetrics: DailyMetrics = {
        guildId,
        date: dateStr,
        messages: totalMessages,
        activeMembers: totalActiveMembers || hourlySnapshot.size, // Approximate
        joins: totalJoins,
        leaves: totalLeaves,
        voiceMinutes: totalVoiceMinutes,
        topChannels,
        createdAt: admin.firestore.Timestamp.now(),
    };

    await db
        .collection('guilds')
        .doc(guildId)
        .collection('metrics_daily')
        .doc(dateStr)
        .set(dailyMetrics);

    logger.info(`Aggregated daily metrics for guild ${guildId}`, {
        date: dateStr,
        messages: totalMessages,
        joins: totalJoins,
    });
}
