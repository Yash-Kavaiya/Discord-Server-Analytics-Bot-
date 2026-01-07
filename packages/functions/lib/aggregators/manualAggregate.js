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
exports.manualAggregate = void 0;
const https_1 = require("firebase-functions/v2/https");
const admin = __importStar(require("firebase-admin"));
const logger = __importStar(require("firebase-functions/logger"));
const dailyAggregation_1 = require("./dailyAggregation");
const db = admin.firestore();
/**
 * Manual Aggregate Function
 * HTTP-callable for testing aggregation manually
 *
 * Usage:
 * - POST /manualAggregate?guildId=123&date=2024-01-01
 * - POST /manualAggregate?all=true&date=2024-01-01
 */
exports.manualAggregate = (0, https_1.onRequest)({
    cors: true,
}, async (req, res) => {
    // Validate request method
    if (req.method !== 'POST') {
        res.status(405).json({ error: 'Method not allowed' });
        return;
    }
    const { guildId, date, all } = req.query;
    // Validate date parameter
    if (!date || typeof date !== 'string') {
        res.status(400).json({ error: 'date parameter is required (YYYY-MM-DD format)' });
        return;
    }
    const dateObj = new Date(date);
    if (isNaN(dateObj.getTime())) {
        res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD' });
        return;
    }
    logger.info('Manual aggregation triggered', { guildId, date, all });
    try {
        if (all === 'true') {
            // Aggregate all guilds
            const guildsSnapshot = await db.collection('guilds').get();
            let processed = 0;
            let errors = 0;
            for (const guildDoc of guildsSnapshot.docs) {
                try {
                    await (0, dailyAggregation_1.aggregateGuildDaily)(guildDoc.id, date, dateObj);
                    processed++;
                }
                catch (error) {
                    logger.error(`Failed to aggregate guild ${guildDoc.id}`, { error });
                    errors++;
                }
            }
            res.json({
                success: true,
                message: `Aggregated ${processed} guilds for ${date}`,
                processed,
                errors,
            });
        }
        else if (guildId && typeof guildId === 'string') {
            // Aggregate single guild
            await (0, dailyAggregation_1.aggregateGuildDaily)(guildId, date, dateObj);
            res.json({
                success: true,
                message: `Aggregated guild ${guildId} for ${date}`,
                guildId,
                date,
            });
        }
        else {
            res.status(400).json({
                error: 'Provide either guildId or all=true parameter',
            });
        }
    }
    catch (error) {
        logger.error('Manual aggregation failed', { error });
        res.status(500).json({
            error: 'Aggregation failed',
            details: error instanceof Error ? error.message : 'Unknown error',
        });
    }
});
//# sourceMappingURL=manualAggregate.js.map