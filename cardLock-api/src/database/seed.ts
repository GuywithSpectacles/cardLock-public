// src/database/seed.ts
import bcrypt from 'bcrypt';
import { db } from './index.js';
import { users, USER_ROLES } from './schemas/user.schema.js';
import { logger } from '../config/logger.js';
import { checkDatabaseConnection } from '../config/database.js';
import { eq } from 'drizzle-orm';

// Seed data configuration
const SEED_CONFIG = {
  bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS || '12'),
  adminCredentials: {
    email: process.env.SEED_ADMIN_EMAIL || 'admin@cardlock.com',
    password: process.env.SEED_ADMIN_PASSWORD || 'admin123456',
    firstName: 'System',
    lastName: 'Administrator',
  },
  testUserCredentials: {
    email: process.env.SEED_USER_EMAIL || 'user@cardlock.com',
    password: process.env.SEED_USER_PASSWORD || 'user123456',
    firstName: 'Test',
    lastName: 'User',
  },
};

async function createUserIfNotExists(userData: {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: 'admin' | 'user';
  isActive?: boolean;
}) {
  try {
    // Check if user already exists
    const existingUser = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, userData.email))
      .limit(1);

    if (existingUser.length > 0) {
      logger.info(`User ${userData.email} already exists, skipping...`);
      return false;
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(
      userData.password,
      SEED_CONFIG.bcryptRounds
    );

    // Create user
    await db.insert(users).values({
      email: userData.email,
      password: hashedPassword,
      firstName: userData.firstName,
      lastName: userData.lastName,
      role: userData.role,
      emailVerifiedAt: new Date(), // Auto-verify seed users
      isActive: userData.isActive ?? true,
    });

    logger.info(`✅ Created ${userData.role} user: ${userData.email}`);
    return true;
  } catch (error) {
    logger.error(`Failed to create user ${userData.email}:`, error);
    throw error;
  }
}

async function seedDatabase() {
  try {
    logger.info('🌱 Starting database seeding...');

    // Check database connection first
    const isConnected = await checkDatabaseConnection();
    if (!isConnected) {
      throw new Error('Database connection failed');
    }

    let usersCreated = 0;

    // Create admin user
    const adminCreated = await createUserIfNotExists({
      email: SEED_CONFIG.adminCredentials.email,
      password: SEED_CONFIG.adminCredentials.password,
      firstName: SEED_CONFIG.adminCredentials.firstName,
      lastName: SEED_CONFIG.adminCredentials.lastName,
      role: USER_ROLES.ADMIN,
    });

    if (adminCreated) usersCreated++;

    // Create test user
    const userCreated = await createUserIfNotExists({
      email: SEED_CONFIG.testUserCredentials.email,
      password: SEED_CONFIG.testUserCredentials.password,
      firstName: SEED_CONFIG.testUserCredentials.firstName,
      lastName: SEED_CONFIG.testUserCredentials.lastName,
      role: USER_ROLES.USER,
    });

    if (userCreated) usersCreated++;

    // Create additional test users if needed
    if (process.env.CREATE_TEST_USERS === 'true') {
      const additionalUsers = [
        {
          email: 'manager@cardlock.com',
          password: 'manager123456',
          firstName: 'Manager',
          lastName: 'User',
          role: USER_ROLES.USER,
        },
        {
          email: 'inactive@cardlock.com',
          password: 'inactive123456',
          firstName: 'Inactive',
          lastName: 'User',
          role: USER_ROLES.USER,
          isActive: false,
        },
      ] as const;

      for (const userData of additionalUsers) {
        const created = await createUserIfNotExists(userData);
        if (created) usersCreated++;
      }
    }

    logger.info(
      `✅ Database seeding completed! Created ${usersCreated} new users.`
    );

    // Log credentials for development
    if (process.env.NODE_ENV === 'development') {
      logger.info('\n📋 Development Credentials:');
      logger.info(
        `👑 Admin: ${SEED_CONFIG.adminCredentials.email} / ${SEED_CONFIG.adminCredentials.password}`
      );
      logger.info(
        `👤 User:  ${SEED_CONFIG.testUserCredentials.email} / ${SEED_CONFIG.testUserCredentials.password}`
      );

      if (process.env.CREATE_TEST_USERS === 'true') {
        logger.info(`👤 Manager: manager@cardlock.com / manager123456`);
        logger.info(
          `❌ Inactive: inactive@cardlock.com / inactive123456 (inactive)`
        );
      }

      logger.info(
        '\n⚠️  Remember to change these credentials in production!\n'
      );
    }

    process.exit(0);
  } catch (error) {
    logger.error('❌ Database seeding failed:', error);
    process.exit(1);
  }
}

// Cleanup function for testing
async function clearDatabase() {
  try {
    logger.warn('🗑️  Clearing all users from database...');

    const deletedUsers = await db.delete(users).returning({ id: users.id });

    logger.warn(`❌ Deleted ${deletedUsers.length} users from database`);
  } catch (error) {
    logger.error('Failed to clear database:', error);
    throw error;
  }
}

// Check command line arguments
const command = process.argv[2];

switch (command) {
  case 'clear':
    clearDatabase().then(() => process.exit(0));
    break;
  case 'reset':
    clearDatabase().then(() => seedDatabase());
    break;
  default:
    seedDatabase();
}

export { seedDatabase, clearDatabase };
