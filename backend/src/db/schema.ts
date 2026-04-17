import { pgTable, uuid, varchar, boolean, timestamp, jsonb, integer } from 'drizzle-orm/pg-core'
import { relations } from 'drizzle-orm'

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  name: varchar('name', { length: 255 }).notNull(),
  password: varchar('password', { length: 255 }).notNull(),
  role: varchar('role', { length: 50 }).notNull().default('user'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

export const appConfig = pgTable('app_config', {
  id: integer('id').primaryKey().default(1),
  measurementPrefix: varchar('measurement_prefix', { length: 20 }).notNull().default('HV'),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})

export const devices = pgTable('devices', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 255 }).notNull(),
  apiKeyHash: varchar('api_key_hash', { length: 64 }).notNull(),
  ownerId: uuid('owner_id').notNull().references(() => users.id),
  createdBy: uuid('created_by').notNull().references(() => users.id),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

export const measurements = pgTable('measurements', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  deviceId: uuid('device_id').notNull().references(() => devices.id),
  label: varchar('label', { length: 255 }),
  sequenceNo: integer('sequence_no').notNull(),
  dataPoints: jsonb('data_points').notNull().$type<[number, number][]>(),
  recordedAt: timestamp('recorded_at').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

export const usersRelations = relations(users, ({ many }) => ({
  measurements: many(measurements),
  ownedDevices: many(devices, { relationName: 'owner' }),
}))

export const devicesRelations = relations(devices, ({ one, many }) => ({
  owner: one(users, { fields: [devices.ownerId], references: [users.id], relationName: 'owner' }),
  creator: one(users, { fields: [devices.createdBy], references: [users.id], relationName: 'creator' }),
  measurements: many(measurements),
}))

export const measurementsRelations = relations(measurements, ({ one }) => ({
  user: one(users, { fields: [measurements.userId], references: [users.id] }),
  device: one(devices, { fields: [measurements.deviceId], references: [devices.id] }),
}))
