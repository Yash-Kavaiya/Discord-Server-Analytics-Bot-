/**
 * Manual Aggregate Function
 * HTTP-callable for testing aggregation manually
 *
 * Usage:
 * - POST /manualAggregate?guildId=123&date=2024-01-01
 * - POST /manualAggregate?all=true&date=2024-01-01
 */
export declare const manualAggregate: import("firebase-functions/v2/https").HttpsFunction;
