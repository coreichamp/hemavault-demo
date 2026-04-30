import { pgTable, uuid, varchar, boolean, timestamp, jsonb, integer, date, text } from 'drizzle-orm/pg-core'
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
  patientId: uuid('patient_id').references(() => patients.id, { onDelete: 'set null' }),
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
  patient: one(patients, { fields: [measurements.patientId], references: [patients.id] }),
}))

export const patients = pgTable('patients', {
  id: uuid('id').primaryKey().defaultRandom(),
  hn: varchar('hn', { length: 50 }).notNull().unique(),
  firstName: varchar('first_name', { length: 255 }).notNull(),
  lastName: varchar('last_name', { length: 255 }).notNull(),
  dateOfBirth: date('date_of_birth'),
  gender: varchar('gender', { length: 10 }),
  bloodType: varchar('blood_type', { length: 5 }),
  phone: varchar('phone', { length: 50 }),
  email: varchar('email', { length: 255 }),
  notes: text('notes'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})
