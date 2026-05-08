/**
 * @module db/logger
 * @description Centralized Winston logger for structured application logging.
 * Log level is controlled via the LOG_LEVEL environment variable.
 */

import winston from 'winston';
import { config } from '../config/env';

/** Application-wide logger instance configured for structured JSON output. */
export const logger = winston.createLogger({
  level: config.NODE_ENV === 'production' ? 'info' : (config.LOG_LEVEL ?? 'debug'),
  format: winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.printf(({ timestamp, level, message, ...meta }) => {
          const metaStr = Object.keys(meta).length
            ? `\n  ${JSON.stringify(meta, null, 2)}`
            : '';
          return `[${timestamp as string}] ${level}: ${message as string}${metaStr}`;
        })
      ),
    }),
  ],
});
