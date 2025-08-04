
import { initTRPC } from '@trpc/server';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import 'dotenv/config';
import cors from 'cors';
import superjson from 'superjson';
import { z } from 'zod';

// Import schemas
import {
  createUserInputSchema,
  loginInputSchema,
  createAgentInputSchema,
  createClientInputSchema,
  createPropertyInputSchema,
  createBlockInputSchema,
  createUnitInputSchema,
  updateUnitStatusInputSchema,
  createReservationInputSchema,
  updateReservationStatusInputSchema,
  getAvailableTimeSlotsInputSchema,
  getClientReservationsInputSchema,
  createBookingInputSchema,
  updateBookingStatusInputSchema,
  getClientBookingsInputSchema,
  propertySearchInputSchema
} from './schema';

// Import handlers
import { createUser, loginUser, getCurrentUser } from './handlers/auth';
import { createAgent, getAgents, getAgentById, updateAgent, deleteAgent } from './handlers/agents';
import { createClient, getClients, getClientById, getClientByUserId, updateClient } from './handlers/clients';
import { createProperty, getProperties, getPropertyById, searchProperties, updateProperty, deleteProperty } from './handlers/properties';
import { createBlock, getBlocksByPropertyId, getBlockById, updateBlock, deleteBlock } from './handlers/blocks';
import { createUnit, getUnitsByBlockId, getUnitById, getAvailableUnits, updateUnitStatus, updateUnit, deleteUnit } from './handlers/units';
import { createReservation, getReservations, getReservationById, getClientReservations, getAvailableTimeSlots, updateReservationStatus, cancelReservation } from './handlers/reservations';
import { createBooking, getBookings, getBookingById, getClientBookings, getPendingBookings, updateBookingStatus, approveBooking, cancelBooking, setBookingKprProcess, setBookingSuccessful } from './handlers/bookings';
import { getDashboardStats, getRecentActivities, getMonthlyStats, getTopPerformingAgents, getPropertyPerformance } from './handlers/dashboard';

const t = initTRPC.create({
  transformer: superjson,
});

const publicProcedure = t.procedure;
const router = t.router;

const appRouter = router({
  // Health check
  healthcheck: publicProcedure.query(() => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }),

  // Auth routes
  createUser: publicProcedure
    .input(createUserInputSchema)
    .mutation(({ input }) => createUser(input)),
  
  login: publicProcedure
    .input(loginInputSchema)
    .mutation(({ input }) => loginUser(input)),
  
  getCurrentUser: publicProcedure
    .input(z.number())
    .query(({ input }) => getCurrentUser(input)),

  // Agent routes
  createAgent: publicProcedure
    .input(createAgentInputSchema)
    .mutation(({ input }) => createAgent(input)),
  
  getAgents: publicProcedure
    .query(() => getAgents()),
  
  getAgentById: publicProcedure
    .input(z.number())
    .query(({ input }) => getAgentById(input)),
  
  updateAgent: publicProcedure
    .input(z.object({ id: z.number(), data: createAgentInputSchema.partial() }))
    .mutation(({ input }) => updateAgent(input.id, input.data)),
  
  deleteAgent: publicProcedure
    .input(z.number())
    .mutation(({ input }) => deleteAgent(input)),

  // Client routes
  createClient: publicProcedure
    .input(createClientInputSchema)
    .mutation(({ input }) => createClient(input)),
  
  getClients: publicProcedure
    .query(() => getClients()),
  
  getClientById: publicProcedure
    .input(z.number())
    .query(({ input }) => getClientById(input)),
  
  getClientByUserId: publicProcedure
    .input(z.number())
    .query(({ input }) => getClientByUserId(input)),
  
  updateClient: publicProcedure
    .input(z.object({ id: z.number(), data: createClientInputSchema.partial() }))
    .mutation(({ input }) => updateClient(input.id, input.data)),

  // Property routes
  createProperty: publicProcedure
    .input(createPropertyInputSchema)
    .mutation(({ input }) => createProperty(input)),
  
  getProperties: publicProcedure
    .query(() => getProperties()),
  
  getPropertyById: publicProcedure
    .input(z.number())
    .query(({ input }) => getPropertyById(input)),
  
  searchProperties: publicProcedure
    .input(propertySearchInputSchema)
    .query(({ input }) => searchProperties(input)),
  
  updateProperty: publicProcedure
    .input(z.object({ id: z.number(), data: createPropertyInputSchema.partial() }))
    .mutation(({ input }) => updateProperty(input.id, input.data)),
  
  deleteProperty: publicProcedure
    .input(z.number())
    .mutation(({ input }) => deleteProperty(input)),

  // Block routes
  createBlock: publicProcedure
    .input(createBlockInputSchema)
    .mutation(({ input }) => createBlock(input)),
  
  getBlocksByPropertyId: publicProcedure
    .input(z.number())
    .query(({ input }) => getBlocksByPropertyId(input)),
  
  getBlockById: publicProcedure
    .input(z.number())
    .query(({ input }) => getBlockById(input)),
  
  updateBlock: publicProcedure
    .input(z.object({ id: z.number(), data: createBlockInputSchema.partial() }))
    .mutation(({ input }) => updateBlock(input.id, input.data)),
  
  deleteBlock: publicProcedure
    .input(z.number())
    .mutation(({ input }) => deleteBlock(input)),

  // Unit routes
  createUnit: publicProcedure
    .input(createUnitInputSchema)
    .mutation(({ input }) => createUnit(input)),
  
  getUnitsByBlockId: publicProcedure
    .input(z.number())
    .query(({ input }) => getUnitsByBlockId(input)),
  
  getUnitById: publicProcedure
    .input(z.number())
    .query(({ input }) => getUnitById(input)),
  
  getAvailableUnits: publicProcedure
    .query(() => getAvailableUnits()),
  
  updateUnitStatus: publicProcedure
    .input(updateUnitStatusInputSchema)
    .mutation(({ input }) => updateUnitStatus(input)),
  
  updateUnit: publicProcedure
    .input(z.object({ id: z.number(), data: createUnitInputSchema.partial() }))
    .mutation(({ input }) => updateUnit(input.id, input.data)),
  
  deleteUnit: publicProcedure
    .input(z.number())
    .mutation(({ input }) => deleteUnit(input)),

  // Reservation routes
  createReservation: publicProcedure
    .input(createReservationInputSchema)
    .mutation(({ input }) => createReservation(input)),
  
  getReservations: publicProcedure
    .query(() => getReservations()),
  
  getReservationById: publicProcedure
    .input(z.number())
    .query(({ input }) => getReservationById(input)),
  
  getClientReservations: publicProcedure
    .input(getClientReservationsInputSchema)
    .query(({ input }) => getClientReservations(input)),
  
  getAvailableTimeSlots: publicProcedure
    .input(getAvailableTimeSlotsInputSchema)
    .query(({ input }) => getAvailableTimeSlots(input)),
  
  updateReservationStatus: publicProcedure
    .input(updateReservationStatusInputSchema)
    .mutation(({ input }) => updateReservationStatus(input)),
  
  cancelReservation: publicProcedure
    .input(z.object({ id: z.number(), reason: z.string() }))
    .mutation(({ input }) => cancelReservation(input.id, input.reason)),

  // Booking routes
  createBooking: publicProcedure
    .input(createBookingInputSchema)
    .mutation(({ input }) => createBooking(input)),
  
  getBookings: publicProcedure
    .query(() => getBookings()),
  
  getBookingById: publicProcedure
    .input(z.number())
    .query(({ input }) => getBookingById(input)),
  
  getClientBookings: publicProcedure
    .input(getClientBookingsInputSchema)
    .query(({ input }) => getClientBookings(input)),
  
  getPendingBookings: publicProcedure
    .query(() => getPendingBookings()),
  
  updateBookingStatus: publicProcedure
    .input(updateBookingStatusInputSchema)
    .mutation(({ input }) => updateBookingStatus(input)),
  
  approveBooking: publicProcedure
    .input(z.object({ id: z.number(), adminNotes: z.string().optional() }))
    .mutation(({ input }) => approveBooking(input.id, input.adminNotes)),
  
  cancelBooking: publicProcedure
    .input(z.object({ id: z.number(), reason: z.string() }))
    .mutation(({ input }) => cancelBooking(input.id, input.reason)),
  
  setBookingKprProcess: publicProcedure
    .input(z.object({ id: z.number(), adminNotes: z.string().optional() }))
    .mutation(({ input }) => setBookingKprProcess(input.id, input.adminNotes)),
  
  setBookingSuccessful: publicProcedure
    .input(z.object({ id: z.number(), adminNotes: z.string().optional() }))
    .mutation(({ input }) => setBookingSuccessful(input.id, input.adminNotes)),

  // Dashboard routes
  getDashboardStats: publicProcedure
    .query(() => getDashboardStats()),
  
  getRecentActivities: publicProcedure
    .query(() => getRecentActivities()),
  
  getMonthlyStats: publicProcedure
    .query(() => getMonthlyStats()),
  
  getTopPerformingAgents: publicProcedure
    .query(() => getTopPerformingAgents()),
  
  getPropertyPerformance: publicProcedure
    .query(() => getPropertyPerformance()),
});

export type AppRouter = typeof appRouter;

async function start() {
  const port = process.env['SERVER_PORT'] || 2022;
  const server = createHTTPServer({
    middleware: (req, res, next) => {
      cors()(req, res, next);
    },
    router: appRouter,
    createContext() {
      return {};
    },
  });
  server.listen(port);
  console.log(`Housing Reservation System TRPC server listening at port: ${port}`);
}

start();
