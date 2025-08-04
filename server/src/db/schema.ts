
import { serial, text, pgTable, timestamp, numeric, integer, boolean, pgEnum } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Enums
export const userRoleEnum = pgEnum('user_role', ['admin', 'agent', 'client']);
export const unitStatusEnum = pgEnum('unit_status', ['available', 'reserved', 'booked', 'sold']);
export const reservationStatusEnum = pgEnum('reservation_status', ['pending', 'confirmed', 'cancelled']);
export const bookingStatusEnum = pgEnum('booking_status', ['pending', 'confirmed', 'kpr_process', 'successful', 'cancelled']);
export const paymentMethodEnum = pgEnum('payment_method', ['cash', 'kpr', 'installment']);

// Users table
export const usersTable = pgTable('users', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  password: text('password').notNull(),
  full_name: text('full_name').notNull(),
  phone: text('phone'),
  role: userRoleEnum('role').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Agents table
export const agentsTable = pgTable('agents', {
  id: serial('id').primaryKey(),
  user_id: integer('user_id').references(() => usersTable.id).notNull(),
  agent_code: text('agent_code').notNull().unique(),
  bio: text('bio'),
  profile_image: text('profile_image'),
  is_active: boolean('is_active').default(true).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Clients table
export const clientsTable = pgTable('clients', {
  id: serial('id').primaryKey(),
  user_id: integer('user_id').references(() => usersTable.id).notNull(),
  ktp_number: text('ktp_number'),
  ktp_image: text('ktp_image'),
  address: text('address'),
  occupation: text('occupation'),
  monthly_income: numeric('monthly_income', { precision: 15, scale: 2 }),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Properties table
export const propertiesTable = pgTable('properties', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  location: text('location').notNull(),
  developer: text('developer'),
  image_url: text('image_url'),
  facilities: text('facilities'),
  is_active: boolean('is_active').default(true).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Blocks table
export const blocksTable = pgTable('blocks', {
  id: serial('id').primaryKey(),
  property_id: integer('property_id').references(() => propertiesTable.id).notNull(),
  block_name: text('block_name').notNull(),
  total_units: integer('total_units').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Units table
export const unitsTable = pgTable('units', {
  id: serial('id').primaryKey(),
  block_id: integer('block_id').references(() => blocksTable.id).notNull(),
  unit_number: text('unit_number').notNull(),
  unit_type: text('unit_type').notNull(),
  land_area: numeric('land_area', { precision: 10, scale: 2 }).notNull(),
  building_area: numeric('building_area', { precision: 10, scale: 2 }).notNull(),
  bedrooms: integer('bedrooms').notNull(),
  bathrooms: integer('bathrooms').notNull(),
  price: numeric('price', { precision: 15, scale: 2 }).notNull(),
  status: unitStatusEnum('status').default('available').notNull(),
  floor_plan_image: text('floor_plan_image'),
  description: text('description'),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Reservations table
export const reservationsTable = pgTable('reservations', {
  id: serial('id').primaryKey(),
  client_id: integer('client_id').references(() => clientsTable.id).notNull(),
  unit_id: integer('unit_id').references(() => unitsTable.id).notNull(),
  agent_id: integer('agent_id').references(() => agentsTable.id).notNull(),
  reservation_date: timestamp('reservation_date').notNull(),
  reservation_time: text('reservation_time').notNull(),
  status: reservationStatusEnum('status').default('pending').notNull(),
  notes: text('notes'),
  cancellation_reason: text('cancellation_reason'),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Bookings table
export const bookingsTable = pgTable('bookings', {
  id: serial('id').primaryKey(),
  reservation_id: integer('reservation_id').references(() => reservationsTable.id).notNull(),
  client_id: integer('client_id').references(() => clientsTable.id).notNull(),
  unit_id: integer('unit_id').references(() => unitsTable.id).notNull(),
  payment_method: paymentMethodEnum('payment_method').notNull(),
  booking_fee: numeric('booking_fee', { precision: 15, scale: 2 }).notNull(),
  total_price: numeric('total_price', { precision: 15, scale: 2 }).notNull(),
  status: bookingStatusEnum('status').default('pending').notNull(),
  ktp_image: text('ktp_image'),
  payment_proof: text('payment_proof'),
  admin_notes: text('admin_notes'),
  cancellation_reason: text('cancellation_reason'),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Relations
export const usersRelations = relations(usersTable, ({ one }) => ({
  agent: one(agentsTable, {
    fields: [usersTable.id],
    references: [agentsTable.user_id]
  }),
  client: one(clientsTable, {
    fields: [usersTable.id],
    references: [clientsTable.user_id]
  })
}));

export const agentsRelations = relations(agentsTable, ({ one, many }) => ({
  user: one(usersTable, {
    fields: [agentsTable.user_id],
    references: [usersTable.id]
  }),
  reservations: many(reservationsTable)
}));

export const clientsRelations = relations(clientsTable, ({ one, many }) => ({
  user: one(usersTable, {
    fields: [clientsTable.user_id],
    references: [usersTable.id]
  }),
  reservations: many(reservationsTable),
  bookings: many(bookingsTable)
}));

export const propertiesRelations = relations(propertiesTable, ({ many }) => ({
  blocks: many(blocksTable)
}));

export const blocksRelations = relations(blocksTable, ({ one, many }) => ({
  property: one(propertiesTable, {
    fields: [blocksTable.property_id],
    references: [propertiesTable.id]
  }),
  units: many(unitsTable)
}));

export const unitsRelations = relations(unitsTable, ({ one, many }) => ({
  block: one(blocksTable, {
    fields: [unitsTable.block_id],
    references: [blocksTable.id]
  }),
  reservations: many(reservationsTable),
  bookings: many(bookingsTable)
}));

export const reservationsRelations = relations(reservationsTable, ({ one, many }) => ({
  client: one(clientsTable, {
    fields: [reservationsTable.client_id],
    references: [clientsTable.id]
  }),
  unit: one(unitsTable, {
    fields: [reservationsTable.unit_id],
    references: [unitsTable.id]
  }),
  agent: one(agentsTable, {
    fields: [reservationsTable.agent_id],
    references: [agentsTable.id]
  }),
  bookings: many(bookingsTable)
}));

export const bookingsRelations = relations(bookingsTable, ({ one }) => ({
  reservation: one(reservationsTable, {
    fields: [bookingsTable.reservation_id],
    references: [reservationsTable.id]
  }),
  client: one(clientsTable, {
    fields: [bookingsTable.client_id],
    references: [clientsTable.id]
  }),
  unit: one(unitsTable, {
    fields: [bookingsTable.unit_id],
    references: [unitsTable.id]
  })
}));

// Export all tables for proper query building
export const tables = {
  users: usersTable,
  agents: agentsTable,
  clients: clientsTable,
  properties: propertiesTable,
  blocks: blocksTable,
  units: unitsTable,
  reservations: reservationsTable,
  bookings: bookingsTable
};
