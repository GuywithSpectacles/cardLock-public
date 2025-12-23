// src/database/schemas/cardStatusHistory.schema.ts

/*
For Deployment Compatibility
*/
import { users } from './user.schema.js';

/*
For Local Compatibility
*/
//import { users } from './user.schema.ts';

import { pgTable, uuid, varchar, timestamp, index } from 'drizzle-orm/pg-core';
import { InferInsertModel, InferSelectModel } from 'drizzle-orm';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';

// Card Status History table
export const cardStatusHistory = pgTable(
  'card_status_history',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    cardNumber: varchar('card_number', { length: 50 }).notNull(),
    previousStatus: varchar('previous_status', { length: 20 }).notNull(), // ACTIVE, HOLD, INACTIVE
    currentStatus: varchar('current_status', { length: 20 }).notNull(), // ACTIVE, HOLD, INACTIVE
    updatedOn: timestamp('updated_on', { withTimezone: true })
      .defaultNow()
      .notNull(),
    userId: uuid('updated_by')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    userName: varchar('user_name', { length: 255 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    cardNumberIdx: index('card_number_idx').on(table.cardNumber),
    updatedOnIdx: index('updated_on_idx').on(table.updatedOn),
    userIdIdx: index('user_id_idx').on(table.userId),
  })
);

// Type inference
export type CardStatusHistory = InferSelectModel<typeof cardStatusHistory>;
export type NewCardStatusHistory = InferInsertModel<typeof cardStatusHistory>;

// Zod schemas
export const insertCardStatusHistorySchema = createInsertSchema(
  cardStatusHistory,
  {
    cardNumber: z
      .string()
      .min(1, 'Card number is required')
      .max(50, 'Card number must be less than 50 characters'),
    previousStatus: z.enum(['ACTIVE', 'HOLD', 'INACTIVE']),
    currentStatus: z.enum(['ACTIVE', 'HOLD', 'INACTIVE']),
    userId: z
      .uuid()
      .refine((val) => val !== null && val !== undefined, 'User ID is required')
      .nonempty({ message: 'User ID is required' }),

    userName: z
      .string()
      .min(1, 'User name is required')
      .max(255, 'User name must be less than 255 characters'),
  }
).omit({
  id: true,
  createdAt: true,
});

export const selectCardStatusHistorySchema =
  createSelectSchema(cardStatusHistory);

// Type exports
export type InsertCardStatusHistory = z.infer<
  typeof insertCardStatusHistorySchema
>;
export type CardStatusHistoryRecord = z.infer<
  typeof selectCardStatusHistorySchema
>;
