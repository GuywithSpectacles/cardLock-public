import { pgTable, index, unique, uuid, varchar, boolean, timestamp, integer, numeric, text, jsonb, pgEnum } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"

export const role = pgEnum("role", ['admin', 'user'])


export const users = pgTable("users", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	email: varchar({ length: 255 }).notNull(),
	password: varchar({ length: 255 }).notNull(),
	firstName: varchar("first_name", { length: 50 }),
	lastName: varchar("last_name", { length: 50 }),
	role: role().default('user').notNull(),
	isActive: boolean("is_active").default(true).notNull(),
	lastLoginAt: timestamp("last_login_at", { withTimezone: true, mode: 'string' }),
	emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true, mode: 'string' }),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	businessName: varchar("business_name", { length: 100 }),
	address: varchar({ length: 255 }),
	website: varchar({ length: 255 }),
	noOfCards: integer("no_of_cards"),
	currentSuppliers: varchar("current_suppliers", { length: 255 }),
	phoneCall: varchar("phone_call", { length: 20 }),
	contactNumber: varchar("contact_number", { length: 20 }),
	stateProvince: varchar("state_province", { length: 50 }),
	marginCentsPerLiter: numeric("margin_cents_per_liter", { precision: 10, scale:  2 }),
	signupDate: timestamp("signup_date", { withTimezone: true, mode: 'string' }),
	notes: text(),
	metadata: jsonb(),
}, (table) => {
	return {
		activeIdx: index("active_idx").using("btree", table.isActive.asc().nullsLast().op("bool_ops")),
		emailIdx: index("email_idx").using("btree", table.email.asc().nullsLast().op("text_ops")),
		roleIdx: index("role_idx").using("btree", table.role.asc().nullsLast().op("enum_ops")),
		usersEmailUnique: unique("users_email_unique").on(table.email),
	}
});
