import { onRequest } from 'firebase-functions/v2/https';
import * as admin from 'firebase-admin';
import * as logger from 'firebase-functions/logger';
import { aggregateGuildDaily } from './dailyAggregation';

const db = admin.firestore();

/**
 * Manual Aggregate Function
 * HTTP-callable for testing aggregation manually
 * 
 * Usage:
 * - POST /manualAggregate?guildId=123&date=2024-01-01
 * - POST /manualAggregate?all=true&date=2024-01-01
 */
export const manualAggregate = onRequest({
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
                    await aggregateGuildDaily(guildDoc.id, date, dateObj);
                    processed++;
                } catch (error) {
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
        } else if (guildId && typeof guildId === 'string') {
            // Aggregate single guild
            await aggregateGuildDaily(guildId, date, dateObj);

            res.json({
                success: true,
                message: `Aggregated guild ${guildId} for ${date}`,
                guildId,
                date,
            });
        } else {
            res.status(400).json({
                error: 'Provide either guildId or all=true parameter',
            });
        }
    } catch (error) {
        logger.error('Manual aggregation failed', { error });
        res.status(500).json({
            error: 'Aggregation failed',
            details: error instanceof Error ? error.message : 'Unknown error',
        });
    }
});
