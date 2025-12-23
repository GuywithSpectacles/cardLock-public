// src/utils/dbTest.js
import { db } from '../database/index.js';
import { sql } from 'drizzle-orm';
import { logger } from '../config/logger.js';
import { checkDatabaseConnection } from '../config/database.js';

async function testConnection() {
  try {
    logger.info('🔄 Testing database connection...');

    // Test connection using our helper
    const isConnected = await checkDatabaseConnection();
    if (!isConnected) {
      throw new Error('Database connection failed');
    }

    // Test basic connection and get version
    const versionResult = await db.execute(sql`SELECT version()`);
    logger.info(`✅ Database connected successfully!`);
    logger.info(`📊 PostgreSQL version: ${versionResult.rows[0].version}`);

    // Test schema tables exist (after migrations)
    try {
      const tableCheck = await db.execute(sql`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_type = 'BASE TABLE'
        ORDER BY table_name
      `);

      if (tableCheck.rows.length > 0) {
        logger.info(
          `📋 Available tables: ${tableCheck.rows.map((row) => row.table_name).join(', ')}`
        );
      } else {
        logger.warn(
          '⚠️  No tables found - run migrations first: npm run db:generate && npm run db:migrate'
        );
      }
    } catch (error) {
      logger.warn(
        '⚠️  Could not check tables - run migrations first: npm run db:generate && npm run db:migrate'
      );
    }

    // Test connection pool with timestamp
    const timestampResult = await db.execute(
      sql`SELECT current_timestamp as now`
    );
    logger.info(`⏰ Current timestamp: ${timestampResult.rows[0].now}`);

    // Test user table specifically if it exists
    try {
      const userCountResult = await db.execute(
        sql`SELECT COUNT(*) as count FROM users`
      );
      logger.info(`👥 Users in database: ${userCountResult.rows[0].count}`);
    } catch (error) {
      logger.warn('⚠️  Users table not found - run migrations first');
    }

    logger.info('🎉 Database test completed successfully!');
  } catch (error) {
    logger.error('❌ Database connection test failed:', error);
    if (error instanceof Error) {
      logger.error('Error details:', {
        name: error.name,
        message: error.message,
        ...(process.env.NODE_ENV === 'development' && { stack: error.stack }),
      });
    }
    process.exit(1);
  } finally {
    process.exit(0);
  }
}

testConnection();
