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
exports.weeklyAggregation = void 0;
const scheduler_1 = require("firebase-functions/v2/scheduler");
const admin = __importStar(require("firebase-admin"));
const logger = __importStar(require("firebase-functions/logger"));
const db = admin.firestore();
/**
 * Weekly Aggregation Function
 * Runs at 1 AM UTC every Sunday
 * Aggregates daily metrics into weekly summaries
 */
exports.weeklyAggregation = (0, scheduler_1.onSchedule)({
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
        }
        catch (error) {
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
async function aggregateGuildWeekly(guildId, weekId, weekStart, weekEnd) {
    // Get date strings for the week
    const dateStrings = [];
    const current = new Date(weekStart);
    while (current <= weekEnd) {
        dateStrings.push(current.toISOString().split('T')[0]);
        current.setUTCDate(current.getUTCDate() + 1);
    }
    // Query daily metrics for this week
    const dailyDocs = [];
    for (const dateStr of dateStrings) {
        const doc = await db
            .collection('guilds')
            .doc(guildId)
            .collection('metrics_daily')
            .doc(dateStr)
            .get();
        if (doc.exists) {
            dailyDocs.push(doc.data());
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
    const weeklyMetrics = {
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
function getWeekId(date) {
    const year = date.getUTCFullYear();
    const startOfYear = new Date(Date.UTC(year, 0, 1));
    const days = Math.floor((date.getTime() - startOfYear.getTime()) / (24 * 60 * 60 * 1000));
    const weekNum = Math.ceil((days + startOfYear.getUTCDay() + 1) / 7);
    return `${year}-W${String(weekNum).padStart(2, '0')}`;
}
//# sourceMappingURL=weeklyAggregation.js.map