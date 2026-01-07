import { IEventHandler, ILogger } from '@discord-analytics/shared';

/**
 * Abstract base class for all event handlers
 * Implements Template Method pattern
 * Liskov Substitution Principle: All handlers can be substituted where BaseEventHandler is expected
 */
export abstract class BaseEventHandler<T = any> implements IEventHandler<T> {
  protected logger: ILogger;

  constructor(logger: ILogger) {
    this.logger = logger;
  }

  /**
   * Template method that orchestrates event handling
   */
  async handle(event: T): Promise<void> {
    try {
      const transformedData = this.transform(event);
      await this.process(transformedData);
    } catch (error) {
      this.logger.error(
        `Error in ${this.constructor.name}`,
        error as Error,
        { event }
      );
      throw error;
    }
  }

  /**
   * Validates if the event should be processed
   * Must be implemented by subclasses
   */
  abstract validate(event: T): boolean;

  /**
   * Transforms raw event data into processable format
   * Must be implemented by subclasses
   */
  abstract transform(event: T): any;

  /**
   * Processes the transformed event data
   * Must be implemented by subclasses
   */
  protected abstract process(data: any): Promise<void>;
}
