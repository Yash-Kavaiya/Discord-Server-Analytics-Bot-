import { onSchedule } from 'firebase-functions/v2/scheduler';
import * as admin from 'firebase-admin';
import * as logger from 'firebase-functions/logger';

const db = admin.firestore();

interface DailyMetrics {
    guildId: string;
    date: string;
    messages: number;
    activeMembers: number;
    joins: number;
    leaves: number;
    voiceMinutes: number;
}

interface WeeklyMetrics {
    guildId: string;
    weekId: string; // YYYY-Www format
    weekStart: admin.firestore.Timestamp;
    weekEnd: admin.firestore.Timestamp;
    messages: number;
    avgDailyMessages: number;
    activeMembers: number;
    joins: number;
    leaves: number;
    netGrowth: number;
    voiceMinutes: number;
    createdAt: admin.firestore.Timestamp;
}

/**
 * Weekly Aggregation Function
 * Runs at 1 AM UTC every Sunday
 * Aggregates daily metrics into weekly summaries
 */
export const weeklyAggregation = onSchedule({
    schedule: '0 1 * * 0', // 1 AM UTC on Sundays
    timeZone: 'UTC',
    retryCount: 3,
}, async (event) => {
    logger.info('Starting weekly aggregation', { scheduleTime: event.scheduleTime });

    // Calculate the previous week's date range
    const today = new Date();
    const lastSunday = new Date(today);
    lastSunday.setUTCDate(today.getUTCDate() - 7);
    lastSunday.setUTCHours(0, 0, 0, 0);

    const lastSaturday = new Date(lastSunday);
    lastSaturday.setUTCDate(lastSunday.getUTCDate() + 6);
    lastSaturday.setUTCHours(23, 59, 59, 999);

    // Get week ID (ISO week format)
    const weekId = getWeekId(lastSunday);

    // Get all guilds
    const guildsSnapshot = await db.collection('guilds').get();

    let processedCount = 0;
    let errorCount = 0;

    for (const guildDoc of guildsSnapshot.docs) {
        try {
            await aggregateGuildWeekly(guildDoc.id, weekId, lastSunday, lastSaturday);
            processedCount++;
        } catch (error) {
            logger.error(`Failed to aggregate guild ${guildDoc.id}`, { error });
            errorCount++;
        }
    }

    logger.info('Weekly aggregation complete', {
        processedGuilds: processedCount,
        errors: errorCount,
        weekId,
    });
});

/**
 * Aggregates daily metrics for a single guild into weekly summary
 */
async function aggregateGuildWeekly(
    guildId: string,
    weekId: string,
    weekStart: Date,
    weekEnd: Date
): Promise<void> {
    // Get date strings for the week
    const dateStrings: string[] = [];
    const current = new Date(weekStart);
    while (current <= weekEnd) {
        dateStrings.push(current.toISOString().split('T')[0]);
        current.setUTCDate(current.getUTCDate() + 1);
    }

    // Query daily metrics for this week
    const dailyDocs: DailyMetrics[] = [];
    for (const dateStr of dateStrings) {
        const doc = await db
            .collection('guilds')
            .doc(guildId)
            .collection('metrics_daily')
            .doc(dateStr)
            .get();

        if (doc.exists) {
            dailyDocs.push(doc.data() as DailyMetrics);
        }
    }

    if (dailyDocs.length === 0) {
        logger.debug(`No daily metrics for guild ${guildId} in week ${weekId}`);
        return;
    }

    // Aggregate metrics
    let totalMessages = 0;
    let totalJoins = 0;
    let totalLeaves = 0;
    let totalVoiceMinutes = 0;
    let maxActiveMembers = 0;

    for (const daily of dailyDocs) {
        totalMessages += daily.messages || 0;
        totalJoins += daily.joins || 0;
        totalLeaves += daily.leaves || 0;
        totalVoiceMinutes += daily.voiceMinutes || 0;
        maxActiveMembers = Math.max(maxActiveMembers, daily.activeMembers || 0);
    }

    const avgDailyMessages = totalMessages / dailyDocs.length;
    const netGrowth = totalJoins - totalLeaves;

    // Write weekly summary
    const weeklyMetrics: WeeklyMetrics = {
        guildId,
        weekId,
        weekStart: admin.firestore.Timestamp.fromDate(weekStart),
        weekEnd: admin.firestore.Timestamp.fromDate(weekEnd),
        messages: totalMessages,
        avgDailyMessages: Math.round(avgDailyMessages * 100) / 100,
        activeMembers: maxActiveMembers,
        joins: totalJoins,
        leaves: totalLeaves,
        netGrowth,
        voiceMinutes: totalVoiceMinutes,
        createdAt: admin.firestore.Timestamp.now(),
    };

    await db
        .collection('guilds')
        .doc(guildId)
        .collection('metrics_weekly')
        .doc(weekId)
        .set(weeklyMetrics);

    logger.info(`Aggregated weekly metrics for guild ${guildId}`, {
        weekId,
        messages: totalMessages,
        netGrowth,
    });
}

/**
 * Gets ISO week ID in format YYYY-Www
 */
function getWeekId(date: Date): string {
    const year = date.getUTCFullYear();
    const startOfYear = new Date(Date.UTC(year, 0, 1));
    const days = Math.floor((date.getTime() - startOfYear.getTime()) / (24 * 60 * 60 * 1000));
    const weekNum = Math.ceil((days + startOfYear.getUTCDay() + 1) / 7);
    return `${year}-W${String(weekNum).padStart(2, '0')}`;
}
