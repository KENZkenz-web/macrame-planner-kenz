import {
  boolean,
  date,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/pg-core'

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('emailVerified').notNull().default(false),
  image: text('image'),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
})

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expiresAt', { withTimezone: true }).notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
  ipAddress: text('ipAddress'),
  userAgent: text('userAgent'),
  userId: text('userId').notNull(),
})

export const account = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('accountId').notNull(),
  providerId: text('providerId').notNull(),
  userId: text('userId').notNull(),
  accessToken: text('accessToken'),
  refreshToken: text('refreshToken'),
  idToken: text('idToken'),
  accessTokenExpiresAt: timestamp('accessTokenExpiresAt', { withTimezone: true }),
  refreshTokenExpiresAt: timestamp('refreshTokenExpiresAt', { withTimezone: true }),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
})

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expiresAt', { withTimezone: true }).notNull(),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
})

export const taskCategories = pgTable('task_categories', {
  id: text('id').primaryKey(),
  userId: text('userId').notNull(),
  name: varchar('name', { length: 64 }).notNull(),
  color: varchar('color', { length: 24 }).notNull().default('taupe'),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
})

export const plannerTasks = pgTable('planner_tasks', {
  id: text('id').primaryKey(),
  userId: text('userId').notNull(),
  title: varchar('title', { length: 180 }).notNull(),
  description: text('description').notNull().default(''),
  notes: text('notes').notNull().default(''),
  scheduledAt: timestamp('scheduledAt', { withTimezone: true }).notNull(),
  priority: varchar('priority', { length: 12 }).notNull().default('medium'),
  categoryId: text('categoryId'),
  recurrence: varchar('recurrence', { length: 12 }),
  completed: boolean('completed').notNull().default(false),
  completedAt: timestamp('completedAt', { withTimezone: true }),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
})

export const journalEntries = pgTable('journal_entries', {
  id: text('id').primaryKey(),
  userId: text('userId').notNull(),
  title: varchar('title', { length: 180 }).notNull(),
  content: text('content').notNull().default(''),
  entryDate: date('entryDate').notNull().defaultNow(),
  category: varchar('category', { length: 64 }).notNull().default('Personal'),
  favorite: boolean('favorite').notNull().default(false),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
})

export const journalPages = pgTable('journal_pages', {
  id: text('id').primaryKey(),
  userId: text('userId').notNull(),
  entryId: text('entryId').notNull(),
  pageIndex: integer('pageIndex').notNull().default(0),
  background: varchar('background', { length: 32 }).notNull().default('paper'),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
})

export const journalElements = pgTable('journal_elements', {
  id: text('id').primaryKey(),
  userId: text('userId').notNull(),
  pageId: text('pageId').notNull(),
  elementType: varchar('elementType', { length: 24 }).notNull(),
  content: text('content').notNull().default(''),
  assetPath: text('assetPath'),
  x: doublePrecision('x').notNull().default(0),
  y: doublePrecision('y').notNull().default(0),
  width: doublePrecision('width').notNull().default(30),
  height: doublePrecision('height').notNull().default(20),
  rotation: doublePrecision('rotation').notNull().default(0),
  zIndex: integer('zIndex').notNull().default(0),
  caption: text('caption').notNull().default(''),
  properties: jsonb('properties').$type<Record<string, string | number | boolean>>().notNull().default({}),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
})

export const journalMedia = pgTable('journal_media', {
  id: text('id').primaryKey(),
  userId: text('userId').notNull(),
  entryId: text('entryId'),
  pageId: text('pageId'),
  assetPath: text('assetPath').notNull().unique(),
  filename: varchar('filename', { length: 180 }).notNull(),
  contentType: varchar('contentType', { length: 80 }).notNull(),
  size: integer('size').notNull(),
  width: integer('width'),
  height: integer('height'),
  caption: text('caption').notNull().default(''),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
})

export const journalEntryTags = pgTable('journal_entry_tags', {
  id: text('id').primaryKey(),
  userId: text('userId').notNull(),
  entryId: text('entryId').notNull(),
  tag: varchar('tag', { length: 40 }).notNull(),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
})

export const journalMonths = pgTable('journal_months', {
  id: text('id').primaryKey(),
  userId: text('userId').notNull(),
  year: integer('year').notNull().default(2027),
  month: integer('month').notNull(),
  coverTitle: varchar('coverTitle', { length: 120 }).notNull().default(''),
  coverNote: text('coverNote').notNull().default(''),
  highlights: jsonb('highlights').$type<string[]>().notNull().default([]),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [uniqueIndex('journal_months_user_year_month_idx').on(table.userId, table.year, table.month)])
