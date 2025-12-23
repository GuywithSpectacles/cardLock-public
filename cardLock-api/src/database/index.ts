// src/database/index.ts
import { createDrizzleClient } from '../config/database.js';
import * as schema from './schemas/index.js';

// Create drizzle instance with all schemas
export const db = createDrizzleClient(schema);

// Export all schemas for external use
export { schema };

// Export types
export type Database = typeof db;

// Re-export commonly used schema items
export * from './schemas/user.schema.js';
export * from './schemas/scheduledReports.schema.js';
export * from './schemas/dailyPricing.schema.js';
export * from './schemas/cardStatusHistory.schema.js';
