import { Firestore } from 'firebase-admin/firestore';
import { ILogger } from '@discord-analytics/shared';

/**
 * Repository for analytics metrics
 * Fetches hourly and daily data from Firestore
 */
export class MetricsRepository {
    private db: Firestore;
    private logger: ILogger;

    constructor(db: Firestore, logger: ILogger) {
        this.db = db;
        this.logger = logger;
    }

    /**
     * Gets aggregated metrics for today
     */
    async getTodayMetrics(guildId: string): Promise<any> {
        try {
            const startOfToday = new Date();
            startOfToday.setUTCHours(0, 0, 0, 0);

            const snapshot = await this.db.collection('guilds')
                .doc(guildId)
                .collection('metrics_hourly')
                .where('hour', '>=', startOfToday)
                .get();

            const totals = {
                messages: 0,
                joins: 0,
                leaves: 0,
                voiceMinutes: 0,
                activeMembers: 0,
            };

            snapshot.forEach(doc => {
                const data = doc.data();
                totals.messages += data.messages || 0;
                totals.joins += data.joins || 0;
                totals.leaves += data.leaves || 0;
                totals.voiceMinutes += data.voiceMinutes || 0;
                // activeMembers is a count per hour, so max value is a rough upper bound
                totals.activeMembers = Math.max(totals.activeMembers, data.activeMembers || 0);
            });

            return totals;
        } catch (error) {
            this.logger.error('Failed to fetch today metrics', error as Error);
            return null;
        }
    }

    /**
     * Gets historical daily metrics
     */
    async getDailyMetrics(guildId: string, limit: number = 7): Promise<any[]> {
        try {
            const snapshot = await this.db.collection('guilds')
                .doc(guildId)
                .collection('metrics_daily')
                .orderBy('date', 'desc')
                .limit(limit)
                .get();

            return snapshot.docs.map(doc => doc.data()).reverse(); // Order chronologically
        } catch (error) {
            this.logger.error('Failed to fetch daily metrics', error as Error);
            return [];
        }
    }
}
