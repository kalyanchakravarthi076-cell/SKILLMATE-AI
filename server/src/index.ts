import { createApp } from './app.js';
import { envConfig } from './config/env.js';
import { logger } from './utils/logger.js';

const app = createApp();

const server = app.listen(envConfig.port, () => {
  logger.info('SKILLMATE AI API server listening', {
    port: envConfig.port,
    nodeEnv: envConfig.nodeEnv,
    geminiModel: envConfig.geminiModel
  });
});

function shutdown(signal: string): void {
  logger.info('Received shutdown signal, closing HTTP server', { signal });
  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
