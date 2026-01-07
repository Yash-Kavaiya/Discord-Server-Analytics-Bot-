/**
 * Daily Aggregation Function
 * Runs at midnight UTC every day
 * Aggregates hourly metrics into daily summaries
 */
export declare const dailyAggregation: import("firebase-functions/v2/scheduler").ScheduleFunction;
/**
 * Aggregates hourly metrics for a single guild into daily summary
 */
export declare function aggregateGuildDaily(guildId: string, dateStr: string, date: Date): Promise<void>;
