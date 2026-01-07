import { Client } from 'discord.js';
import { IEventHandler, ILogger } from '@discord-analytics/shared';

/**
 * Routes Discord events to registered handlers
 * Single Responsibility: Event routing and delegation
 * Open/Closed: New handlers can be registered without modifying this class
 */
export class EventRouter {
  private handlers: Map<string, IEventHandler[]> = new Map();
  private logger: ILogger;

  constructor(logger: ILogger) {
    this.logger = logger;
  }

  /**
   * Registers an event handler
   * Open/Closed Principle: Extend by adding new handlers
   */
  registerHandler(eventName: string, handler: IEventHandler): void {
    if (!this.handlers.has(eventName)) {
      this.handlers.set(eventName, []);
    }
    this.handlers.get(eventName)!.push(handler);
    this.logger.info(`Registered handler for event: ${eventName}`);
  }

  /**
   * Attaches router to Discord client
   */
  attachToClient(client: Client): void {
    this.handlers.forEach((handlers, eventName) => {
      client.on(eventName, async (...args) => {
        await this.routeEvent(eventName, args[0]);
      });
    });
    this.logger.info(`Event router attached with ${this.handlers.size} event types`);
  }

  /**
   * Routes an event to all registered handlers
   */
  private async routeEvent(eventName: string, event: any): Promise<void> {
    const handlers = this.handlers.get(eventName);
    if (!handlers || handlers.length === 0) {
      return;
    }

    for (const handler of handlers) {
      try {
        // Validate before processing
        if (!handler.validate(event)) {
          continue;
        }

        // Transform and handle
        const transformedData = handler.transform(event);
        await handler.handle(transformedData);
      } catch (error) {
        this.logger.error(
          `Error handling event ${eventName}`,
          error as Error,
          { eventName, handlerName: handler.constructor.name }
        );
      }
    }
  }

  /**
   * Gets all registered event types
   */
  getRegisteredEvents(): string[] {
    return Array.from(this.handlers.keys());
  }
}
