/**
 * Interface for collecting and aggregating metrics
 */
export interface IMetricsCollector<T = any> {
  /**
   * Collects metrics from an event
   */
  collect(data: T): Promise<void>;

  /**
   * Aggregates collected metrics
   */
  aggregate(): Promise<any>;

  /**
   * Flushes buffered metrics to storage
   */
  flush(): Promise<void>;
}
