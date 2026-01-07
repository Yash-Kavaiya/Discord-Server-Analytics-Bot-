/**
 * Interface Segregation Principle (I in SOLID)
 * Base interface for all event handlers
 */
export interface IEventHandler<T = any> {
  /**
   * Handles the event
   */
  handle(event: T): Promise<void>;

  /**
   * Validates if the event should be processed
   */
  validate(event: T): boolean;

  /**
   * Transforms raw event data into processable format
   */
  transform(event: T): any;
}
