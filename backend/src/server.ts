import { getEnv } from './config/env.js';
import { buildApp } from './app.js';
import { createLogger } from './utils/logger.js';

const logger = createLogger('server');

async function main(): Promise<void> {
  const env = getEnv();
  const app = await buildApp();

  const shutdown = async (signal: string) => {
    logger.info({ signal }, 'Shutting down TOT backend');
    try {
      await app.close();
      process.exit(0);
    } catch (error) {
      logger.error({ err: error }, 'Error during shutdown');
      process.exit(1);
    }
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));

  await app.listen({ host: env.HOST, port: env.PORT });
  logger.info(
    {
      host: env.HOST,
      port: env.PORT,
      env: env.NODE_ENV,
      urls: {
        live: `http://${env.HOST}:${env.PORT}/health/live`,
        ready: `http://${env.HOST}:${env.PORT}/health/ready`,
        status: `http://${env.HOST}:${env.PORT}/api/v1/status`,
      },
    },
    'TOT backend listening',
  );
}

main().catch((error) => {
  logger.fatal({ err: error }, 'Failed to start TOT backend');
  process.exit(1);
});
