// src/database/migrate.ts
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { db } from './index.js';
import { logger } from '../config/logger.js';
import { checkDatabaseConnection } from '../config/database.js';

async function runMigrations() {
  try {
    logger.info('🔄 Running database migrations...');

    // Check database connection first
    const isConnected = await checkDatabaseConnection();
    if (!isConnected) {
      throw new Error('Database connection failed');
    }

    // Run migrations
    await migrate(db, {
      migrationsFolder: './src/database/migrations',
    });

    logger.info('✅ Database migrations completed successfully!');
    process.exit(0);
  } catch (error) {
    logger.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

runMigrations();
