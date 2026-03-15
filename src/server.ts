import { createApp } from './app';
import { env } from './config/env';
import { testDbConnection } from './config/db';
import { runMigrations } from './db/migrate';
import { registerJobProcessors } from './jobs';
import { logger } from './shared/logger';

async function bootstrap(): Promise<void> {
  try {
    // 1. Test database connection
    await testDbConnection();

    // 2. Run database migrations
    await runMigrations();

    // 3. Register background job processors
    registerJobProcessors();

    // 4. Create and start Express server
    const app = createApp();

    app.listen(env.PORT, () => {
      logger.info(`🚀 Server running on http://localhost:${env.PORT}`);
      logger.info(`📋 Environment: ${env.NODE_ENV}`);
    });
  } catch (error) {
    logger.error({ error }, '❌ Failed to start server');
    process.exit(1);
  }
}

bootstrap();
