import { ILogger } from '@discord-analytics/shared';

/**
 * Simple console logger implementation
 * Implements ILogger interface for dependency injection
 */
export class Logger implements ILogger {
  private context: string;

  constructor(context: string = 'App') {
    this.context = context;
  }

  info(message: string, meta?: any): void {
    console.log(this.formatMessage('INFO', message, meta));
  }

  error(message: string, error?: Error, meta?: any): void {
    console.error(this.formatMessage('ERROR', message, { error: error?.message, stack: error?.stack, ...meta }));
  }

  warn(message: string, meta?: any): void {
    console.warn(this.formatMessage('WARN', message, meta));
  }

  debug(message: string, meta?: any): void {
    console.debug(this.formatMessage('DEBUG', message, meta));
  }

  private formatMessage(level: string, message: string, meta?: any): string {
    const timestamp = new Date().toISOString();
    const metaStr = meta ? ` ${JSON.stringify(meta)}` : '';
    return `[${timestamp}] [${level}] [${this.context}] ${message}${metaStr}`;
  }
}
