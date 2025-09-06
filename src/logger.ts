import { appendFileSync } from 'fs';
import { join } from 'path';

export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
}

export class Logger {
  private level: LogLevel;
  private logFile: string;

  constructor(debug: boolean = false) {
    this.level = debug ? LogLevel.DEBUG : LogLevel.INFO;
    this.logFile = join(process.cwd(), 'mcp-remix-server', 'logs', 'server.log');
  }

  private log(level: LogLevel, message: string, data?: any) {
    if (level < this.level) return;

    const timestamp = new Date().toISOString();
    const levelStr = LogLevel[level];
    const logEntry = `[${timestamp}] [${levelStr}] ${message}${data ? ` ${JSON.stringify(data)}` : ''}\n`;

    // Write to file
    try {
      appendFileSync(this.logFile, logEntry);
    } catch (err) {
      // Silently fail if can't write to file
    }

    // Also write to stderr for debugging
    if (this.level === LogLevel.DEBUG) {
      process.stderr.write(logEntry);
    }
  }

  debug(message: string, data?: any) {
    this.log(LogLevel.DEBUG, message, data);
  }

  info(message: string, data?: any) {
    this.log(LogLevel.INFO, message, data);
  }

  warn(message: string, data?: any) {
    this.log(LogLevel.WARN, message, data);
  }

  error(message: string, data?: any) {
    this.log(LogLevel.ERROR, message, data);
  }
}