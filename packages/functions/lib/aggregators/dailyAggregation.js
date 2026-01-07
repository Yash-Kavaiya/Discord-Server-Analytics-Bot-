"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.dailyAggregation = void 0;
exports.aggregateGuildDaily = aggregateGuildDaily;
const scheduler_1 = require("firebase-functions/v2/scheduler");
const admin = __importStar(require("firebase-admin"));
const logger = __importStar(require("firebase-functions/logger"));
const db = admin.firestore();
/**
 * Daily Aggregation Function
 * Runs at midnight UTC every day
 * Aggregates hourly metrics into daily summaries
 */
exports.dailyAggregation = (0, scheduler_1.onSchedule)({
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
        }
        catch (error) {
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
async function aggregateGuildDaily(guildId, dateStr, date) {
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
        const data = doc.data();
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
    const dailyMetrics = {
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
//# sourceMappingURL=dailyAggregation.js.map