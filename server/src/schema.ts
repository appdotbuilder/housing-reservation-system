
import { z } from 'zod';

// Enums
export const userRoleEnum = z.enum(['admin', 'agent', 'client']);
export const unitStatusEnum = z.enum(['available', 'reserved', 'booked', 'sold']);
export const reservationStatusEnum = z.enum(['pending', 'confirmed', 'cancelled']);
export const bookingStatusEnum = z.enum(['pending', 'confirmed', 'kpr_process', 'successful', 'cancelled']);
export const paymentMethodEnum = z.enum(['cash', 'kpr', 'installment']);

// User schemas
export const userSchema = z.object({
  id: z.number(),
  email: z.string().email(),
  password: z.string(),
  full_name: z.string(),
  phone: z.string().nullable(),
  role: userRoleEnum,
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type User = z.infer<typeof userSchema>;

export const createUserInputSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  full_name: z.string(),
  phone: z.string().nullable(),
  role: userRoleEnum
});

export type CreateUserInput = z.infer<typeof createUserInputSchema>;

export const loginInputSchema = z.object({
  email: z.string().email(),
  password: z.string()
});

export type LoginInput = z.infer<typeof loginInputSchema>;

// Agent schemas
export const agentSchema = z.object({
  id: z.number(),
  user_id: z.number(),
  agent_code: z.string(),
  bio: z.string().nullable(),
  profile_image: z.string().nullable(),
  is_active: z.boolean(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Agent = z.infer<typeof agentSchema>;

export const createAgentInputSchema = z.object({
  user_id: z.number(),
  agent_code: z.string(),
  bio: z.string().nullable(),
  profile_image: z.string().nullable(),
  is_active: z.boolean().default(true)
});

export type CreateAgentInput = z.infer<typeof createAgentInputSchema>;

// Client schemas
export const clientSchema = z.object({
  id: z.number(),
  user_id: z.number(),
  ktp_number: z.string().nullable(),
  ktp_image: z.string().nullable(),
  address: z.string().nullable(),
  occupation: z.string().nullable(),
  monthly_income: z.number().nullable(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Client = z.infer<typeof clientSchema>;

export const createClientInputSchema = z.object({
  user_id: z.number(),
  ktp_number: z.string().nullable(),
  ktp_image: z.string().nullable(),
  address: z.string().nullable(),
  occupation: z.string().nullable(),
  monthly_income: z.number().nullable()
});

export type CreateClientInput = z.infer<typeof createClientInputSchema>;

// Property schemas
export const propertySchema = z.object({
  id: z.number(),
  name: z.string(),
  description: z.string().nullable(),
  location: z.string(),
  developer: z.string().nullable(),
  image_url: z.string().nullable(),
  facilities: z.string().nullable(),
  is_active: z.boolean(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Property = z.infer<typeof propertySchema>;

export const createPropertyInputSchema = z.object({
  name: z.string(),
  description: z.string().nullable(),
  location: z.string(),
  developer: z.string().nullable(),
  image_url: z.string().nullable(),
  facilities: z.string().nullable(),
  is_active: z.boolean().default(true)
});

export type CreatePropertyInput = z.infer<typeof createPropertyInputSchema>;

// Block schemas
export const blockSchema = z.object({
  id: z.number(),
  property_id: z.number(),
  block_name: z.string(),
  total_units: z.number().int(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Block = z.infer<typeof blockSchema>;

export const createBlockInputSchema = z.object({
  property_id: z.number(),
  block_name: z.string(),
  total_units: z.number().int().positive()
});

export type CreateBlockInput = z.infer<typeof createBlockInputSchema>;

// Unit schemas
export const unitSchema = z.object({
  id: z.number(),
  block_id: z.number(),
  unit_number: z.string(),
  unit_type: z.string(),
  land_area: z.number(),
  building_area: z.number(),
  bedrooms: z.number().int(),
  bathrooms: z.number().int(),
  price: z.number(),
  status: unitStatusEnum,
  floor_plan_image: z.string().nullable(),
  description: z.string().nullable(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Unit = z.infer<typeof unitSchema>;

export const createUnitInputSchema = z.object({
  block_id: z.number(),
  unit_number: z.string(),
  unit_type: z.string(),
  land_area: z.number().positive(),
  building_area: z.number().positive(),
  bedrooms: z.number().int().nonnegative(),
  bathrooms: z.number().int().nonnegative(),
  price: z.number().positive(),
  status: unitStatusEnum.default('available'),
  floor_plan_image: z.string().nullable(),
  description: z.string().nullable()
});

export type CreateUnitInput = z.infer<typeof createUnitInputSchema>;

export const updateUnitStatusInputSchema = z.object({
  id: z.number(),
  status: unitStatusEnum
});

export type UpdateUnitStatusInput = z.infer<typeof updateUnitStatusInputSchema>;

// Reservation schemas
export const reservationSchema = z.object({
  id: z.number(),
  client_id: z.number(),
  unit_id: z.number(),
  agent_id: z.number(),
  reservation_date: z.coerce.date(),
  reservation_time: z.string(),
  status: reservationStatusEnum,
  notes: z.string().nullable(),
  cancellation_reason: z.string().nullable(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Reservation = z.infer<typeof reservationSchema>;

export const createReservationInputSchema = z.object({
  client_id: z.number(),
  unit_id: z.number(),
  agent_id: z.number(),
  reservation_date: z.coerce.date(),
  reservation_time: z.string(),
  notes: z.string().nullable()
});

export type CreateReservationInput = z.infer<typeof createReservationInputSchema>;

export const updateReservationStatusInputSchema = z.object({
  id: z.number(),
  status: reservationStatusEnum,
  cancellation_reason: z.string().nullable()
});

export type UpdateReservationStatusInput = z.infer<typeof updateReservationStatusInputSchema>;

export const getAvailableTimeSlotsInputSchema = z.object({
  agent_id: z.number(),
  date: z.coerce.date()
});

export type GetAvailableTimeSlotsInput = z.infer<typeof getAvailableTimeSlotsInputSchema>;

// Booking schemas
export const bookingSchema = z.object({
  id: z.number(),
  reservation_id: z.number(),
  client_id: z.number(),
  unit_id: z.number(),
  payment_method: paymentMethodEnum,
  booking_fee: z.number(),
  total_price: z.number(),
  status: bookingStatusEnum,
  ktp_image: z.string().nullable(),
  payment_proof: z.string().nullable(),
  admin_notes: z.string().nullable(),
  cancellation_reason: z.string().nullable(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Booking = z.infer<typeof bookingSchema>;

export const createBookingInputSchema = z.object({
  reservation_id: z.number(),
  client_id: z.number(),
  unit_id: z.number(),
  payment_method: paymentMethodEnum,
  booking_fee: z.number().positive(),
  total_price: z.number().positive(),
  ktp_image: z.string().nullable(),
  payment_proof: z.string().nullable()
});

export type CreateBookingInput = z.infer<typeof createBookingInputSchema>;

export const updateBookingStatusInputSchema = z.object({
  id: z.number(),
  status: bookingStatusEnum,
  admin_notes: z.string().nullable(),
  cancellation_reason: z.string().nullable()
});

export type UpdateBookingStatusInput = z.infer<typeof updateBookingStatusInputSchema>;

// Dashboard stats schema
export const dashboardStatsSchema = z.object({
  total_properties: z.number().int(),
  total_units: z.number().int(),
  available_units: z.number().int(),
  reserved_units: z.number().int(),
  booked_units: z.number().int(),
  sold_units: z.number().int(),
  total_reservations: z.number().int(),
  pending_reservations: z.number().int(),
  total_bookings: z.number().int(),
  pending_bookings: z.number().int(),
  kpr_process_bookings: z.number().int(),
  successful_bookings: z.number().int(),
  total_clients: z.number().int(),
  total_agents: z.number().int()
});

export type DashboardStats = z.infer<typeof dashboardStatsSchema>;

// Search and filter schemas
export const propertySearchInputSchema = z.object({
  location: z.string().optional(),
  min_price: z.number().optional(),
  max_price: z.number().optional(),
  bedrooms: z.number().int().optional(),
  bathrooms: z.number().int().optional(),
  unit_type: z.string().optional()
});

export type PropertySearchInput = z.infer<typeof propertySearchInputSchema>;

export const getClientReservationsInputSchema = z.object({
  client_id: z.number()
});

export type GetClientReservationsInput = z.infer<typeof getClientReservationsInputSchema>;

export const getClientBookingsInputSchema = z.object({
  client_id: z.number()
});

export type GetClientBookingsInput = z.infer<typeof getClientBookingsInputSchema>;
