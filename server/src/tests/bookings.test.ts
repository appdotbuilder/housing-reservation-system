
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { 
  bookingsTable, 
  unitsTable, 
  reservationsTable, 
  clientsTable, 
  usersTable, 
  agentsTable,
  propertiesTable,
  blocksTable
} from '../db/schema';
import { 
  type CreateBookingInput, 
  type UpdateBookingStatusInput,
  type GetClientBookingsInput
} from '../schema';
import {
  createBooking,
  getBookings,
  getBookingById,
  getClientBookings,
  getPendingBookings,
  updateBookingStatus,
  approveBooking,
  cancelBooking,
  setBookingKprProcess,
  setBookingSuccessful
} from '../handlers/bookings';
import { eq } from 'drizzle-orm';

// Test data
const testUser = {
  email: 'client@example.com',
  password: 'password123',
  full_name: 'Test Client',
  phone: '081234567890',
  role: 'client' as const
};

const testAgentUser = {
  email: 'agent@example.com',
  password: 'password123',
  full_name: 'Test Agent',
  phone: '081234567891',
  role: 'agent' as const
};

const testProperty = {
  name: 'Test Property',
  description: 'A property for testing',
  location: 'Test Location',
  developer: 'Test Developer',
  image_url: null,
  facilities: null,
  is_active: true
};

const testBlock = {
  property_id: 0, // Will be set after property creation
  block_name: 'Block A',
  total_units: 10
};

const testUnit = {
  block_id: 0, // Will be set after block creation
  unit_number: 'A01',
  unit_type: '2BR',
  land_area: 100.5,
  building_area: 80.3,
  bedrooms: 2,
  bathrooms: 1,
  price: 500000000,
  status: 'reserved' as const,
  floor_plan_image: null,
  description: null
};

const testClient = {
  user_id: 0, // Will be set after user creation
  ktp_number: '1234567890123456',
  ktp_image: null,
  address: 'Test Address',
  occupation: 'Engineer',
  monthly_income: 10000000
};

const testAgent = {
  user_id: 0, // Will be set after agent user creation
  agent_code: 'AG001',
  bio: null,
  profile_image: null,
  is_active: true
};

const testReservation = {
  client_id: 0, // Will be set after client creation
  unit_id: 0, // Will be set after unit creation
  agent_id: 0, // Will be set after agent creation
  reservation_date: new Date('2024-02-15'),
  reservation_time: '10:00',
  status: 'confirmed' as const,
  notes: 'Test reservation',
  cancellation_reason: null
};

const testBookingInput: CreateBookingInput = {
  reservation_id: 0, // Will be set after reservation creation
  client_id: 0, // Will be set after client creation
  unit_id: 0, // Will be set after unit creation
  payment_method: 'cash' as const,
  booking_fee: 50000000,
  total_price: 500000000,
  ktp_image: 'ktp.jpg',
  payment_proof: 'payment.jpg'
};

// Helper function to create all prerequisite data
async function createPrerequisiteData() {
  // Create users
  const userResult = await db.insert(usersTable)
    .values(testUser)
    .returning()
    .execute();
  const userId = userResult[0].id;

  const agentUserResult = await db.insert(usersTable)
    .values(testAgentUser)
    .returning()
    .execute();
  const agentUserId = agentUserResult[0].id;

  // Create client (convert numeric field to string)
  const clientResult = await db.insert(clientsTable)
    .values({ 
      ...testClient, 
      user_id: userId,
      monthly_income: testClient.monthly_income.toString()
    })
    .returning()
    .execute();
  const clientId = clientResult[0].id;

  // Create agent
  const agentResult = await db.insert(agentsTable)
    .values({ ...testAgent, user_id: agentUserId })
    .returning()
    .execute();
  const agentId = agentResult[0].id;

  // Create property
  const propertyResult = await db.insert(propertiesTable)
    .values(testProperty)
    .returning()
    .execute();
  const propertyId = propertyResult[0].id;

  // Create block
  const blockResult = await db.insert(blocksTable)
    .values({ ...testBlock, property_id: propertyId })
    .returning()
    .execute();
  const blockId = blockResult[0].id;

  // Create unit (convert numeric fields to strings)
  const unitResult = await db.insert(unitsTable)
    .values({
      ...testUnit,
      block_id: blockId,
      land_area: testUnit.land_area.toString(),
      building_area: testUnit.building_area.toString(),
      price: testUnit.price.toString()
    })
    .returning()
    .execute();
  const unitId = unitResult[0].id;

  // Create reservation
  const reservationResult = await db.insert(reservationsTable)
    .values({
      ...testReservation,
      client_id: clientId,
      unit_id: unitId,
      agent_id: agentId
    })
    .returning()
    .execute();
  const reservationId = reservationResult[0].id;

  return { userId, clientId, agentId, unitId, reservationId };
}

describe('Booking Handlers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  describe('createBooking', () => {
    it('should create a booking successfully', async () => {
      const { clientId, unitId, reservationId } = await createPrerequisiteData();

      const input: CreateBookingInput = {
        ...testBookingInput,
        reservation_id: reservationId,
        client_id: clientId,
        unit_id: unitId
      };

      const result = await createBooking(input);

      expect(result.reservation_id).toEqual(reservationId);
      expect(result.client_id).toEqual(clientId);
      expect(result.unit_id).toEqual(unitId);
      expect(result.payment_method).toEqual('cash');
      expect(result.booking_fee).toEqual(50000000);
      expect(result.total_price).toEqual(500000000);
      expect(result.status).toEqual('pending');
      expect(result.ktp_image).toEqual('ktp.jpg');
      expect(result.payment_proof).toEqual('payment.jpg');
      expect(result.id).toBeDefined();
      expect(result.created_at).toBeInstanceOf(Date);
    });

    it('should update unit status to booked after creating booking', async () => {
      const { clientId, unitId, reservationId } = await createPrerequisiteData();

      const input: CreateBookingInput = {
        ...testBookingInput,
        reservation_id: reservationId,
        client_id: clientId,
        unit_id: unitId
      };

      await createBooking(input);

      const unit = await db.select()
        .from(unitsTable)
        .where(eq(unitsTable.id, unitId))
        .execute();

      expect(unit[0].status).toEqual('booked');
    });

    it('should throw error if reservation is not confirmed', async () => {
      const { clientId, unitId, agentId } = await createPrerequisiteData();

      // Create pending reservation
      const pendingReservation = await db.insert(reservationsTable)
        .values({
          client_id: clientId,
          unit_id: unitId,
          agent_id: agentId,
          reservation_date: new Date('2024-02-16'),
          reservation_time: '11:00',
          status: 'pending',
          notes: null,
          cancellation_reason: null
        })
        .returning()
        .execute();

      const input: CreateBookingInput = {
        ...testBookingInput,
        reservation_id: pendingReservation[0].id,
        client_id: clientId,
        unit_id: unitId
      };

      expect(createBooking(input)).rejects.toThrow(/only confirmed reservations can be booked/i);
    });

    it('should throw error if unit is not reserved', async () => {
      const { clientId, unitId, reservationId } = await createPrerequisiteData();

      // Update unit to available
      await db.update(unitsTable)
        .set({ status: 'available' })
        .where(eq(unitsTable.id, unitId))
        .execute();

      const input: CreateBookingInput = {
        ...testBookingInput,
        reservation_id: reservationId,
        client_id: clientId,
        unit_id: unitId
      };

      expect(createBooking(input)).rejects.toThrow(/unit must be reserved to create booking/i);
    });
  });

  describe('getBookings', () => {
    it('should return all bookings', async () => {
      const { clientId, unitId, reservationId } = await createPrerequisiteData();

      // Create multiple bookings
      const input1: CreateBookingInput = {
        ...testBookingInput,
        reservation_id: reservationId,
        client_id: clientId,
        unit_id: unitId
      };

      await createBooking(input1);

      const result = await getBookings();

      expect(result).toHaveLength(1);
      expect(result[0].client_id).toEqual(clientId);
      expect(result[0].booking_fee).toEqual(50000000);
      expect(typeof result[0].booking_fee).toEqual('number');
    });

    it('should return empty array when no bookings exist', async () => {
      const result = await getBookings();
      expect(result).toHaveLength(0);
    });
  });

  describe('getBookingById', () => {
    it('should return booking by id', async () => {
      const { clientId, unitId, reservationId } = await createPrerequisiteData();

      const input: CreateBookingInput = {
        ...testBookingInput,
        reservation_id: reservationId,
        client_id: clientId,
        unit_id: unitId
      };

      const booking = await createBooking(input);
      const result = await getBookingById(booking.id);

      expect(result).not.toBeNull();
      expect(result!.id).toEqual(booking.id);
      expect(result!.client_id).toEqual(clientId);
      expect(result!.total_price).toEqual(500000000);
      expect(typeof result!.total_price).toEqual('number');
    });

    it('should return null for non-existent booking', async () => {
      const result = await getBookingById(999);
      expect(result).toBeNull();
    });
  });

  describe('getClientBookings', () => {
    it('should return bookings for specific client', async () => {
      const { clientId, unitId, reservationId } = await createPrerequisiteData();

      const input: CreateBookingInput = {
        ...testBookingInput,
        reservation_id: reservationId,
        client_id: clientId,
        unit_id: unitId
      };

      await createBooking(input);

      const getInput: GetClientBookingsInput = { client_id: clientId };
      const result = await getClientBookings(getInput);

      expect(result).toHaveLength(1);
      expect(result[0].client_id).toEqual(clientId);
      expect(result[0].booking_fee).toEqual(50000000);
    });

    it('should throw error for non-existent client', async () => {
      const getInput: GetClientBookingsInput = { client_id: 999 };
      expect(getClientBookings(getInput)).rejects.toThrow(/client not found/i);
    });
  });

  describe('getPendingBookings', () => {
    it('should return only pending bookings', async () => {
      const { clientId, unitId, reservationId } = await createPrerequisiteData();

      const input: CreateBookingInput = {
        ...testBookingInput,
        reservation_id: reservationId,
        client_id: clientId,
        unit_id: unitId
      };

      await createBooking(input);

      const result = await getPendingBookings();

      expect(result).toHaveLength(1);
      expect(result[0].status).toEqual('pending');
      expect(result[0].client_id).toEqual(clientId);
    });
  });

  describe('updateBookingStatus', () => {
    it('should update booking status successfully', async () => {
      const { clientId, unitId, reservationId } = await createPrerequisiteData();

      const input: CreateBookingInput = {
        ...testBookingInput,
        reservation_id: reservationId,
        client_id: clientId,
        unit_id: unitId
      };

      const booking = await createBooking(input);

      const updateInput: UpdateBookingStatusInput = {
        id: booking.id,
        status: 'confirmed',
        admin_notes: 'Approved by admin',
        cancellation_reason: null
      };

      const result = await updateBookingStatus(updateInput);

      expect(result.status).toEqual('confirmed');
      expect(result.admin_notes).toEqual('Approved by admin');
      expect(result.total_price).toEqual(500000000);
      expect(typeof result.total_price).toEqual('number');
    });

    it('should throw error for non-existent booking', async () => {
      const updateInput: UpdateBookingStatusInput = {
        id: 999,
        status: 'confirmed',
        admin_notes: null,
        cancellation_reason: null
      };

      expect(updateBookingStatus(updateInput)).rejects.toThrow(/booking not found/i);
    });
  });

  describe('approveBooking', () => {
    it('should approve pending booking', async () => {
      const { clientId, unitId, reservationId } = await createPrerequisiteData();

      const input: CreateBookingInput = {
        ...testBookingInput,
        reservation_id: reservationId,
        client_id: clientId,
        unit_id: unitId
      };

      const booking = await createBooking(input);
      const result = await approveBooking(booking.id, 'Approved by admin');

      expect(result.status).toEqual('confirmed');
      expect(result.admin_notes).toEqual('Approved by admin');
    });

    it('should throw error for non-pending booking', async () => {
      const { clientId, unitId, reservationId } = await createPrerequisiteData();

      const input: CreateBookingInput = {
        ...testBookingInput,
        reservation_id: reservationId,
        client_id: clientId,
        unit_id: unitId
      };

      const booking = await createBooking(input);

      // First approve it
      await approveBooking(booking.id);

      // Try to approve again
      expect(approveBooking(booking.id)).rejects.toThrow(/only pending bookings can be approved/i);
    });
  });

  describe('cancelBooking', () => {
    it('should cancel booking and revert unit status', async () => {
      const { clientId, unitId, reservationId } = await createPrerequisiteData();

      const input: CreateBookingInput = {
        ...testBookingInput,
        reservation_id: reservationId,
        client_id: clientId,
        unit_id: unitId
      };

      const booking = await createBooking(input);
      const result = await cancelBooking(booking.id, 'Client requested cancellation');

      expect(result.status).toEqual('cancelled');
      expect(result.cancellation_reason).toEqual('Client requested cancellation');

      // Check unit status reverted to available
      const unit = await db.select()
        .from(unitsTable)
        .where(eq(unitsTable.id, unitId))
        .execute();

      expect(unit[0].status).toEqual('available');
    });
  });

  describe('setBookingKprProcess', () => {
    it('should set confirmed booking to KPR process', async () => {
      const { clientId, unitId, reservationId } = await createPrerequisiteData();

      const input: CreateBookingInput = {
        ...testBookingInput,
        reservation_id: reservationId,
        client_id: clientId,
        unit_id: unitId,
        payment_method: 'kpr'
      };

      const booking = await createBooking(input);
      await approveBooking(booking.id); // First confirm it

      const result = await setBookingKprProcess(booking.id, 'KPR application submitted');

      expect(result.status).toEqual('kpr_process');
      expect(result.admin_notes).toEqual('KPR application submitted');
    });

    it('should throw error for non-confirmed booking', async () => {
      const { clientId, unitId, reservationId } = await createPrerequisiteData();

      const input: CreateBookingInput = {
        ...testBookingInput,
        reservation_id: reservationId,
        client_id: clientId,
        unit_id: unitId
      };

      const booking = await createBooking(input);

      expect(setBookingKprProcess(booking.id)).rejects.toThrow(/only confirmed bookings can be set to kpr process/i);
    });
  });

  describe('setBookingSuccessful', () => {
    it('should set booking successful and update unit to sold', async () => {
      const { clientId, unitId, reservationId } = await createPrerequisiteData();

      const input: CreateBookingInput = {
        ...testBookingInput,
        reservation_id: reservationId,
        client_id: clientId,
        unit_id: unitId
      };

      const booking = await createBooking(input);
      const result = await setBookingSuccessful(booking.id, 'Payment completed');

      expect(result.status).toEqual('successful');
      expect(result.admin_notes).toEqual('Payment completed');

      // Check unit status updated to sold
      const unit = await db.select()
        .from(unitsTable)
        .where(eq(unitsTable.id, unitId))
        .execute();

      expect(unit[0].status).toEqual('sold');
    });
  });
});
