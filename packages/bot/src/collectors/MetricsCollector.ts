import { IMetricsCollector, ILogger } from '@discord-analytics/shared';
import { Firestore } from 'firebase-admin/firestore';

interface MetricEvent {
  type: string;
  guildId: string;
  timestamp?: Date;
  [key: string]: any;
}

/**
 * Collects and buffers metrics before writing to Firestore
 * Single Responsibility: Metric collection and batching
 * Uses in-memory buffer to reduce Firestore write operations
 */
export class MetricsCollector implements IMetricsCollector<MetricEvent> {
  private buffer: Map<string, any[]> = new Map();
  private db: Firestore;
  private logger: ILogger;
  private flushInterval: NodeJS.Timeout | null = null;
  private readonly FLUSH_INTERVAL_MS = 30000; // 30 seconds

  constructor(db: Firestore, logger: ILogger) {
    this.db = db;
    this.logger = logger;
    this.startAutoFlush();
  }

  /**
   * Collects a metric event into the buffer
   */
  async collect(data: MetricEvent): Promise<void> {
    const { guildId, type } = data;
    const key = `${guildId}:${type}`;

    if (!this.buffer.has(key)) {
      this.buffer.set(key, []);
    }

    this.buffer.get(key)!.push({
      ...data,
      timestamp: data.timestamp || new Date(),
    });

    this.logger.debug(`Collected ${type} event for guild ${guildId}`);
  }

  /**
   * Aggregates buffered metrics
   */
  async aggregate(): Promise<any> {
    const aggregated: Record<string, any> = {};

    for (const [key, events] of this.buffer.entries()) {
      const [guildId, type] = key.split(':');

      if (!aggregated[guildId]) {
        aggregated[guildId] = {};
      }

      aggregated[guildId][type] = {
        count: events.length,
        events,
      };
    }

    return aggregated;
  }

  /**
   * Flushes buffered metrics to Firestore
   */
  async flush(): Promise<void> {
    if (this.buffer.size === 0) {
      return;
    }

    this.logger.info(`Flushing ${this.buffer.size} metric buffers to Firestore`);

    try {
      const aggregated = await this.aggregate();
      const batch = this.db.batch();
      const now = new Date();
      const hourKey = this.getHourKey(now);

      for (const [guildId, metrics] of Object.entries(aggregated) as [string, Record<string, { count: number; events: any[] }>][]) {
        const docRef = this.db
          .collection('guilds')
          .doc(guildId)
          .collection('metrics_hourly')
          .doc(hourKey);

        // Increment counters
        const updates: Record<string, any> = {};

        if (metrics.message) {
          updates.messages = (metrics.message.count || 0);
          updates.activeMembers = new Set(
            metrics.message.events.map((e: any) => e.userId)
          ).size;
        }

        if (metrics.join) {
          updates.joins = metrics.join.count || 0;
        }

        if (metrics.leave) {
          updates.leaves = metrics.leave.count || 0;
        }

        batch.set(docRef, {
          guildId,
          hour: now,
          ...updates,
        }, { merge: true });
      }

      await batch.commit();
      this.buffer.clear();
      this.logger.info('Metrics flushed successfully');
    } catch (error) {
      this.logger.error('Failed to flush metrics', error as Error);
      throw error;
    }
  }

  /**
   * Starts automatic flushing
   */
  private startAutoFlush(): void {
    this.flushInterval = setInterval(() => {
      this.flush().catch((error) => {
        this.logger.error('Auto-flush failed', error);
      });
    }, this.FLUSH_INTERVAL_MS);

    this.logger.info(`Started auto-flush with interval ${this.FLUSH_INTERVAL_MS}ms`);
  }

  /**
   * Stops automatic flushing
   */
  stopAutoFlush(): void {
    if (this.flushInterval) {
      clearInterval(this.flushInterval);
      this.flushInterval = null;
      this.logger.info('Stopped auto-flush');
    }
  }

  /**
   * Gets hour key for grouping (YYYY-MM-DD-HH)
   */
  private getHourKey(date: Date): string {
    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    const day = String(date.getUTCDate()).padStart(2, '0');
    const hour = String(date.getUTCHours()).padStart(2, '0');
    return `${year}-${month}-${day}-${hour}`;
  }
}
