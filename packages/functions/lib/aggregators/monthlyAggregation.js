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
exports.monthlyAggregation = void 0;
const scheduler_1 = require("firebase-functions/v2/scheduler");
const admin = __importStar(require("firebase-admin"));
const logger = __importStar(require("firebase-functions/logger"));
const db = admin.firestore();
/**
 * Monthly Aggregation Function
 * Runs at 2 AM UTC on the 1st of each month
 * Aggregates daily metrics into monthly summaries
 */
exports.monthlyAggregation = (0, scheduler_1.onSchedule)({
    schedule: '0 2 1 * *', // 2 AM UTC on 1st of month
    timeZone: 'UTC',
    retryCount: 3,
}, async (event) => {
    logger.info('Starting monthly aggregation', { scheduleTime: event.scheduleTime });
    // Calculate the previous month's date range
    const today = new Date();
    const lastMonth = new Date(today.getUTCFullYear(), today.getUTCMonth() - 1, 1);
    const monthStart = new Date(Date.UTC(lastMonth.getUTCFullYear(), lastMonth.getUTCMonth(), 1));
    const monthEnd = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 0, 23, 59, 59, 999));
    const monthId = `${lastMonth.getUTCFullYear()}-${String(lastMonth.getUTCMonth() + 1).padStart(2, '0')}`;
    // Get all guilds
    const guildsSnapshot = await db.collection('guilds').get();
    let processedCount = 0;
    let errorCount = 0;
    for (const guildDoc of guildsSnapshot.docs) {
        try {
            await aggregateGuildMonthly(guildDoc.id, monthId, monthStart, monthEnd);
            processedCount++;
        }
        catch (error) {
            logger.error(`Failed to aggregate guild ${guildDoc.id}`, { error });
            errorCount++;
        }
    }
    logger.info('Monthly aggregation complete', {
        processedGuilds: processedCount,
        errors: errorCount,
        monthId,
    });
});
/**
 * Aggregates daily metrics for a single guild into monthly summary
 */
async function aggregateGuildMonthly(guildId, monthId, monthStart, monthEnd) {
    // Query daily metrics for this month
    const startStr = monthStart.toISOString().split('T')[0];
    const endStr = monthEnd.toISOString().split('T')[0];
    const dailySnapshot = await db
        .collection('guilds')
        .doc(guildId)
        .collection('metrics_daily')
        .where('date', '>=', startStr)
        .where('date', '<=', endStr)
        .get();
    if (dailySnapshot.empty) {
        logger.debug(`No daily metrics for guild ${guildId} in month ${monthId}`);
        return;
    }
    // Aggregate metrics
    let totalMessages = 0;
    let totalJoins = 0;
    let totalLeaves = 0;
    let totalVoiceMinutes = 0;
    let maxActiveMembers = 0;
    const dailyDocs = dailySnapshot.docs.map((doc) => doc.data());
    for (const daily of dailyDocs) {
        totalMessages += daily.messages || 0;
        totalJoins += daily.joins || 0;
        totalLeaves += daily.leaves || 0;
        totalVoiceMinutes += daily.voiceMinutes || 0;
        maxActiveMembers = Math.max(maxActiveMembers, daily.activeMembers || 0);
    }
    const netGrowth = totalJoins - totalLeaves;
    const avgDailyMessages = totalMessages / dailyDocs.length;
    // Calculate growth rate based on member count
    const guildDoc = await db.collection('guilds').doc(guildId).get();
    const currentMembers = guildDoc.data()?.currentMetrics?.totalMembers || 0;
    const startMembers = currentMembers - netGrowth;
    const growthRate = startMembers > 0
        ? Math.round((netGrowth / startMembers) * 10000) / 100
        : 0;
    // Write monthly summary
    const monthlyMetrics = {
        guildId,
        monthId,
        monthStart: admin.firestore.Timestamp.fromDate(monthStart),
        monthEnd: admin.firestore.Timestamp.fromDate(monthEnd),
        messages: totalMessages,
        avgDailyMessages: Math.round(avgDailyMessages * 100) / 100,
        activeMembers: maxActiveMembers,
        joins: totalJoins,
        leaves: totalLeaves,
        netGrowth,
        growthRate,
        voiceMinutes: totalVoiceMinutes,
        daysTracked: dailyDocs.length,
        createdAt: admin.firestore.Timestamp.now(),
    };
    await db
        .collection('guilds')
        .doc(guildId)
        .collection('metrics_monthly')
        .doc(monthId)
        .set(monthlyMetrics);
    logger.info(`Aggregated monthly metrics for guild ${guildId}`, {
        monthId,
        messages: totalMessages,
        netGrowth,
        growthRate,
    });
}
//# sourceMappingURL=monthlyAggregation.js.map