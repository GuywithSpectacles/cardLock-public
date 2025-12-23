// src/database/schemas/user.schema.ts
import {
  pgTable,
  uuid,
  varchar,
  boolean,
  timestamp,
  pgEnum,
  index,
  integer,
  decimal,
  text,
  jsonb,
} from 'drizzle-orm/pg-core';
import { InferInsertModel, InferSelectModel } from 'drizzle-orm';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';

// Enums
export const roleEnum = pgEnum('role', ['admin', 'user']);

// Users table - using camelCase for TypeScript properties, snake_case for DB columns
export const users = pgTable(
  'users',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    email: varchar('email', { length: 255 }).notNull().unique(),
    password: varchar('password', { length: 255 }).notNull(),
    firstName: varchar('first_name', { length: 50 }), // DB column is snake_case
    lastName: varchar('last_name', { length: 50 }), // DB column is snake_case
    role: roleEnum('role').default('user').notNull(),
    // Add these fields after the existing fields, before the timestamps
    businessName: varchar('business_name', { length: 100 }),
    address: varchar('address', { length: 255 }),
    website: varchar('website', { length: 255 }),
    noOfCards: integer('no_of_cards'),
    currentSuppliers: varchar('current_suppliers', { length: 255 }),
    phoneCall: varchar('phone_call', { length: 20 }),
    contactNumber: varchar('contact_number', { length: 20 }),
    stateProvince: varchar('state_province', { length: 50 }),
    marginCentsPerLiter: decimal('margin_cents_per_liter', {
      precision: 10,
      scale: 2,
    }),
    signupDate: timestamp('signup_date', { withTimezone: true }),
    notes: text('notes'),
    metadata: jsonb('metadata'),
    isActive: boolean('is_active').default(true).notNull(), // DB column is snake_case
    lastLoginAt: timestamp('last_login_at', { withTimezone: true }), // DB column is snake_case
    emailVerifiedAt: timestamp('email_verified_at', { withTimezone: true }), // DB column is snake_case
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(), // DB column is snake_case
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(), // DB column is snake_case
  },
  (table) => ({
    emailIdx: index('email_idx').on(table.email),
    roleIdx: index('role_idx').on(table.role),
    activeIdx: index('active_idx').on(table.isActive),
  })
);

// Type inference
export type User = InferSelectModel<typeof users>;
export type NewUser = InferInsertModel<typeof users>;

// Enhanced Zod schemas for validation
export const insertUserSchema = createInsertSchema(users, {
  email: z
    .string()
    .email('Invalid email format')
    .min(5, 'Email must be at least 5 characters')
    .max(255, 'Email must be less than 255 characters')
    .toLowerCase()
    .trim(),
  // Password is generated server-side, not required in registration request
  firstName: z
    .string()
    .max(50, 'First name must be less than 50 characters')
    .trim()
    .nullable()
    .optional(),
  lastName: z
    .string()
    .max(50, 'Last name must be less than 50 characters')
    .trim()
    .nullable()
    .optional(),
  role: z.enum(['admin', 'user']).default('user'),
  businessName: z
    .string()
    .min(1, 'Business name must not be empty')
    .max(100, 'Business name must be less than 100 characters')
    .trim()
    .optional(),
  address: z
    .string()
    .max(255, 'Address must be less than 255 characters')
    .trim()
    .optional(),
  website: z
    .string()
    .url('Invalid website URL')
    .max(255, 'Website must be less than 255 characters')
    .optional(),
  noOfCards: z
    .number()
    .int('Number of cards must be an integer')
    .min(0, 'Number of cards cannot be negative')
    .optional(),
  currentSuppliers: z
    .string()
    .max(255, 'Current suppliers must be less than 255 characters')
    .trim()
    .optional(),
  phoneCall: z
    .string()
    .max(20, 'Contact number must be less than 20 characters')
    // .regex(/^[\+]?[1-9][\d]{0,15}$/, 'Invalid contact number format')
    .optional(),
  contactNumber: z
    .string()
    .max(20, 'Contact number must be less than 20 characters')
    // .regex(/^[\+]?[1-9][\d]{0,15}$/, 'Invalid contact number format')
    .optional(),
  stateProvince: z
    .string()
    .max(50, 'State/Province must be less than 50 characters')
    .trim()
    .optional(),
  marginCentsPerLiter: z
    .union([z.number(), z.string(), z.null()])
    .transform((val) => {
      if (val === null || val === undefined) return undefined;
      const num = typeof val === 'string' ? parseFloat(val) : val;
      return num;
    })
    .refine(
      (val) => val === undefined || !isNaN(val as number),
      'Margin must be a valid number'
    )
    .refine(
      (val) => val === undefined || (val as number) >= 0,
      'Margin cannot be negative'
    )
    .refine(
      (val) => val === undefined || (val as number) <= 999999.99,
      'Margin too large'
    )
    .optional(),
  notes: z
    .string()
    .max(1000, 'Notes must be less than 1000 characters')
    .trim()
    .optional(),
  signupDate: z.coerce.date().optional(),
  metadata: z
    .record(z.string(), z.any())
    .optional()
    .refine((val) => {
      if (!val) return true;
      return Object.keys(val).length <= 50;
    }, 'Metadata cannot have more than 50 keys'),
  isActive: z.boolean().default(true),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  lastLoginAt: true,
  emailVerifiedAt: true,
  password: true, // Omit password from registration request
});

export const selectUserSchema = createSelectSchema(users);

// Update user schema (for PATCH operations) - Fixed the omit issue
export const updateUserSchema = createInsertSchema(users)
  .partial()
  .omit({
    createdAt: true,
    updatedAt: true,
    lastLoginAt: true,
    emailVerifiedAt: true,
  })
  .extend({
    metadata: z
      .record(z.string(), z.any())
      .optional()
      .refine((val) => {
        if (!val) return true;
        return Object.keys(val).length <= 50;
      }, 'Metadata cannot have more than 50 keys'),
  });

// Public user schema (without password and sensitive fields)
export const publicUserSchema = selectUserSchema.omit({
  password: true,
});

// User profile schema (for profile updates)
export const userProfileSchema = z.object({
  firstName: z
    .string()
    .max(50, 'First name must be less than 50 characters')
    .trim()
    .optional(),
  lastName: z
    .string()
    .min(1, 'Last name is required')
    .max(50, 'Last name must be less than 50 characters')
    .trim()
    .optional(),
  email: z
    .string()
    .email('Invalid email format')
    .min(5, 'Email must be at least 5 characters')
    .max(255, 'Email must be less than 255 characters')
    .toLowerCase()
    .trim()
    .optional(),
});

// Login response user schema (minimal user info for responses)
export const authUserSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  firstName: z.string(),
  lastName: z.string(),
  role: z.enum(['admin', 'user']),
  isActive: z.boolean(),
  emailVerifiedAt: z.date().nullable(),
  lastLoginAt: z.date().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

// Type exports
export type PublicUser = z.infer<typeof publicUserSchema>;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type UpdateUser = z.infer<typeof updateUserSchema>;
export type UserProfile = z.infer<typeof userProfileSchema>;
export type AuthUser = z.infer<typeof authUserSchema>;
export type UserWithPassword = User;
export type UserRole = 'admin' | 'user';

// Constants
export const USER_ROLES = {
  ADMIN: 'admin' as const,
  USER: 'user' as const,
} as const;

// Validation helpers
export const validateUserRole = (role: string): role is UserRole => {
  return ['admin', 'user'].includes(role);
};

export const isAdmin = (user: { role: string }): boolean => {
  return user.role === USER_ROLES.ADMIN;
};

export const isActiveUser = (user: { isActive: boolean }): boolean => {
  return user.isActive === true;
};

export const isEmailVerified = (user: {
  emailVerifiedAt: Date | null;
}): boolean => {
  return user.emailVerifiedAt !== null;
};
