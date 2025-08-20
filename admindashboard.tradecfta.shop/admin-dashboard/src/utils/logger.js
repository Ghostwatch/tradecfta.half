const winston = require('winston');
const path = require('path');

// Define log levels
const levels = {
    error: 0,
    warn: 1,
    info: 2,
    http: 3,
    debug: 4
};

// Define colors for each level
const colors = {
    error: 'red',
    warn: 'yellow',
    info: 'green',
    http: 'magenta',
    debug: 'white'
};

// Add colors to winston
winston.addColors(colors);

// Create format for logging
const format = winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss:ms' }),
    winston.format.colorize({ all: true }),
    winston.format.printf(
        (info) => `${info.timestamp} ${info.level}: ${info.message}`
    )
);

// Define log file paths
const logDir = path.join(__dirname, '../../logs');
const errorLogPath = path.join(logDir, 'error.log');
const combinedLogPath = path.join(logDir, 'combined.log');

// Create logger instance
const logger = winston.createLogger({
    levels,
    format,
    transports: [
        // Write error logs to error.log
        new winston.transports.File({
            filename: errorLogPath,
            level: 'error',
            format: winston.format.combine(
                winston.format.uncolorize(),
                winston.format.json()
            )
        }),
        // Write all logs to combined.log
        new winston.transports.File({
            filename: combinedLogPath,
            format: winston.format.combine(
                winston.format.uncolorize(),
                winston.format.json()
            )
        })
    ]
});

// Add console transport in development
if (process.env.NODE_ENV !== 'production') {
    logger.add(new winston.transports.Console({
        format: winston.format.combine(
            winston.format.colorize(),
            winston.format.simple()
        )
    }));
}

// Export logger instance
module.exports = logger;
