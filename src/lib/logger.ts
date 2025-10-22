/**
 * Global logger service for application-wide logging
 *
 * This module provides centralized logging functionality for errors,
 * warnings, and informational messages throughout the application.
 */

export enum LogLevel {
    ERROR = "ERROR",
    WARN = "WARN",
    INFO = "INFO",
    DEBUG = "DEBUG",
}

export interface LogEntry {
    timestamp: string;
    level: LogLevel;
    message: string;
    context?: Record<string, unknown>;
    endpoint?: string;
    userId?: string;
    error?: {
        message: string;
        stack?: string;
        code?: string;
    };
}

/**
 * Format a log entry for output
 */
function formatLogEntry(entry: LogEntry): string {
    return JSON.stringify(entry, null, 2);
}

/**
 * Log an error message
 *
 * @param message - Error message
 * @param context - Additional context (endpoint, userId, etc.)
 * @param error - Optional error object
 */
export function logError(
    message: string,
    context?: Omit<LogEntry, "timestamp" | "level" | "message">,
    error?: Error
): void {
    const logEntry: LogEntry = {
        timestamp: new Date().toISOString(),
        level: LogLevel.ERROR,
        message,
        ...context,
        error: error
            ? {
                message: error.message,
                stack: error.stack,
                code: "code" in error ? String(error.code) : undefined,
            }
            : undefined,
    };

    console.error(formatLogEntry(logEntry));
}

/**
 * Log a warning message
 *
 * @param message - Warning message
 * @param context - Additional context
 */
export function logWarn(
    message: string,
    context?: Omit<LogEntry, "timestamp" | "level" | "message">
): void {
    const logEntry: LogEntry = {
        timestamp: new Date().toISOString(),
        level: LogLevel.WARN,
        message,
        ...context,
    };

    console.warn(formatLogEntry(logEntry));
}

/**
 * Log an informational message
 *
 * @param message - Info message
 * @param context - Additional context
 */
export function logInfo(
    message: string,
    context?: Omit<LogEntry, "timestamp" | "level" | "message">
): void {
    const logEntry: LogEntry = {
        timestamp: new Date().toISOString(),
        level: LogLevel.INFO,
        message,
        ...context,
    };

    console.info(formatLogEntry(logEntry));
}

/**
 * Log a debug message (only in development)
 *
 * @param message - Debug message
 * @param context - Additional context
 */
export function logDebug(
    message: string,
    context?: Omit<LogEntry, "timestamp" | "level" | "message">
): void {
    if (import.meta.env.DEV) {
        const logEntry: LogEntry = {
            timestamp: new Date().toISOString(),
            level: LogLevel.DEBUG,
            message,
            ...context,
        };

        console.debug(formatLogEntry(logEntry));
    }
}

/**
 * Create a logger instance for a specific endpoint
 *
 * @param endpoint - The API endpoint (e.g., "/api/profiles/me")
 * @returns Logger functions with endpoint context pre-filled
 */
export function createEndpointLogger(endpoint: string) {
    return {
        error: (message: string, context?: Record<string, unknown>, error?: Error) =>
            logError(message, { endpoint, context }, error),
        warn: (message: string, context?: Record<string, unknown>) =>
            logWarn(message, { endpoint, context }),
        info: (message: string, context?: Record<string, unknown>) =>
            logInfo(message, { endpoint, context }),
        debug: (message: string, context?: Record<string, unknown>) =>
            logDebug(message, { endpoint, context }),
    };
}
