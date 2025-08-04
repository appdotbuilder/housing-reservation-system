
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, clientsTable, agentsTable, propertiesTable, blocksTable, unitsTable, reservationsTable } from '../db/schema';
import { type CreateReservationInput, type GetAvailableTimeSlotsInput, type GetClientReservationsInput, type UpdateReservationStatusInput } from '../schema';
import { createReservation, getReservations, getReservationById, getClientReservations, getAvailableTimeSlots, updateReservationStatus, cancelReservation } from '../handlers/reservations';
import { eq } from 'drizzle-orm';

describe('Reservations Handlers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let testUserId: number;
  let testClientId: number;
  let testAgentId: number;
  let testUnitId: number;

  beforeEach(async () => {
    // Create test user for client
    const clientUser = await db.insert(usersTable)
      .values({
        email: 'client@test.com',
        password: 'password123',
        full_name: 'Test Client',
        phone: '123456789',
        role: 'client'
      })
      .returning()
      .execute();
    testUserId = clientUser[0].id;

    // Create test client
    const client = await db.insert(clientsTable)
      .values({
        user_id: testUserId,
        ktp_number: '1234567890',
        address: 'Test Address',
        occupation: 'Developer',
        monthly_income: '10000000.00'
      })
      .returning()
      .execute();
    testClientId = client[0].id;

    // Create test user for agent
    const agentUser = await db.insert(usersTable)
      .values({
        email: 'agent@test.com',
        password: 'password123',
        full_name: 'Test Agent',
        phone: '987654321',
        role: 'agent'
      })
      .returning()
      .execute();

    // Create test agent
    const agent = await db.insert(agentsTable)
      .values({
        user_id: agentUser[0].id,
        agent_code: 'AG001',
        bio: 'Experienced agent',
        is_active: true
      })
      .returning()
      .execute();
    testAgentId = agent[0].id;

    // Create test property
    const property = await db.insert(propertiesTable)
      .values({
        name: 'Test Property',
        location: 'Test Location',
        developer: 'Test Developer',
        is_active: true
      })
      .returning()
      .execute();

    // Create test block
    const block = await db.insert(blocksTable)
      .values({
        property_id: property[0].id,
        block_name: 'Block A',
        total_units: 10
      })
      .returning()
      .execute();

    // Create test unit
    const unit = await db.insert(unitsTable)
      .values({
        block_id: block[0].id,
        unit_number: 'A001',
        unit_type: '2BR',
        land_area: '100.00',
        building_area: '80.00',
        bedrooms: 2,
        bathrooms: 1,
        price: '500000000.00',
        status: 'available'
      })
      .returning()
      .execute();
    testUnitId = unit[0].id;
  });

  describe('createReservation', () => {
    const testInput: CreateReservationInput = {
      client_id: 0, // Will be set in test
      unit_id: 0, // Will be set in test
      agent_id: 0, // Will be set in test
      reservation_date: new Date('2024-12-25'),
      reservation_time: '10:00',
      notes: 'Test reservation'
    };

    it('should create a reservation successfully', async () => {
      const input = { ...testInput, client_id: testClientId, unit_id: testUnitId, agent_id: testAgentId };
      
      const result = await createReservation(input);

      expect(result.client_id).toEqual(testClientId);
      expect(result.unit_id).toEqual(testUnitId);
      expect(result.agent_id).toEqual(testAgentId);
      expect(result.reservation_date).toEqual(input.reservation_date);
      expect(result.reservation_time).toEqual('10:00');
      expect(result.status).toEqual('pending');
      expect(result.notes).toEqual('Test reservation');
      expect(result.id).toBeDefined();
      expect(result.created_at).toBeInstanceOf(Date);
    });

    it('should update unit status to reserved after creation', async () => {
      const input = { ...testInput, client_id: testClientId, unit_id: testUnitId, agent_id: testAgentId };
      
      await createReservation(input);

      const unit = await db.select()
        .from(unitsTable)
        .where(eq(unitsTable.id, testUnitId))
        .execute();

      expect(unit[0].status).toEqual('reserved');
    });

    it('should throw error for non-existent client', async () => {
      const input = { ...testInput, client_id: 99999, unit_id: testUnitId, agent_id: testAgentId };
      
      await expect(createReservation(input)).rejects.toThrow(/Client with ID 99999 not found/i);
    });

    it('should throw error for non-existent unit', async () => {
      const input = { ...testInput, client_id: testClientId, unit_id: 99999, agent_id: testAgentId };
      
      await expect(createReservation(input)).rejects.toThrow(/Unit with ID 99999 not found/i);
    });

    it('should throw error for non-existent agent', async () => {
      const input = { ...testInput, client_id: testClientId, unit_id: testUnitId, agent_id: 99999 };
      
      await expect(createReservation(input)).rejects.toThrow(/Agent with ID 99999 not found/i);
    });

    it('should throw error when unit is not available', async () => {
      // First make unit unavailable
      await db.update(unitsTable)
        .set({ status: 'booked' })
        .where(eq(unitsTable.id, testUnitId))
        .execute();

      const input = { ...testInput, client_id: testClientId, unit_id: testUnitId, agent_id: testAgentId };
      
      await expect(createReservation(input)).rejects.toThrow(/Unit is not available for reservation/i);
    });
  });

  describe('getReservations', () => {
    it('should return empty array when no reservations exist', async () => {
      const result = await getReservations();
      expect(result).toEqual([]);
    });

    it('should return all reservations', async () => {
      // Create test reservation
      await db.insert(reservationsTable)
        .values({
          client_id: testClientId,
          unit_id: testUnitId,
          agent_id: testAgentId,
          reservation_date: new Date('2024-12-25'),
          reservation_time: '10:00',
          status: 'pending',
          notes: 'Test reservation'
        })
        .execute();

      const result = await getReservations();
      
      expect(result).toHaveLength(1);
      expect(result[0].client_id).toEqual(testClientId);
      expect(result[0].unit_id).toEqual(testUnitId);
      expect(result[0].agent_id).toEqual(testAgentId);
      expect(result[0].status).toEqual('pending');
    });
  });

  describe('getReservationById', () => {
    it('should return null for non-existent reservation', async () => {
      const result = await getReservationById(99999);
      expect(result).toBeNull();
    });

    it('should return reservation by ID', async () => {
      const reservation = await db.insert(reservationsTable)
        .values({
          client_id: testClientId,
          unit_id: testUnitId,
          agent_id: testAgentId,
          reservation_date: new Date('2024-12-25'),
          reservation_time: '10:00',
          status: 'pending',
          notes: 'Test reservation'
        })
        .returning()
        .execute();

      const result = await getReservationById(reservation[0].id);
      
      expect(result).not.toBeNull();
      expect(result?.id).toEqual(reservation[0].id);
      expect(result?.client_id).toEqual(testClientId);
      expect(result?.status).toEqual('pending');
    });
  });

  describe('getClientReservations', () => {
    it('should return empty array for client with no reservations', async () => {
      const input: GetClientReservationsInput = { client_id: testClientId };
      
      const result = await getClientReservations(input);
      expect(result).toEqual([]);
    });

    it('should return all reservations for specific client', async () => {
      // Create reservations for test client
      await db.insert(reservationsTable)
        .values({
          client_id: testClientId,
          unit_id: testUnitId,
          agent_id: testAgentId,
          reservation_date: new Date('2024-12-25'),
          reservation_time: '10:00',
          status: 'pending',
          notes: 'First reservation'
        })
        .execute();

      await db.insert(reservationsTable)
        .values({
          client_id: testClientId,
          unit_id: testUnitId,
          agent_id: testAgentId,
          reservation_date: new Date('2024-12-26'),
          reservation_time: '14:00',
          status: 'confirmed',
          notes: 'Second reservation'
        })
        .execute();

      const input: GetClientReservationsInput = { client_id: testClientId };
      const result = await getClientReservations(input);
      
      expect(result).toHaveLength(2);
      expect(result.every(r => r.client_id === testClientId)).toBe(true);
    });
  });

  describe('getAvailableTimeSlots', () => {
    it('should return all time slots when no reservations exist', async () => {
      const input: GetAvailableTimeSlotsInput = {
        agent_id: testAgentId,
        date: new Date('2024-12-25')
      };

      const result = await getAvailableTimeSlots(input);
      
      expect(result).toHaveLength(33); // All time slots from 09:00 to 17:00 in 15-minute intervals
      expect(result).toContain('09:00');
      expect(result).toContain('17:00');
      expect(result).toContain('12:30');
    });

    it('should exclude slots within 1.5 hour buffer of existing reservations', async () => {
      // Create reservation at 12:00
      await db.insert(reservationsTable)
        .values({
          client_id: testClientId,
          unit_id: testUnitId,
          agent_id: testAgentId,
          reservation_date: new Date('2024-12-25'),
          reservation_time: '12:00',
          status: 'confirmed',
          notes: 'Test reservation'
        })
        .execute();

      const input: GetAvailableTimeSlotsInput = {
        agent_id: testAgentId,
        date: new Date('2024-12-25')
      };

      const result = await getAvailableTimeSlots(input);
      
      // Should exclude slots from 10:30 to 13:30 (1.5 hours before and after 12:00)
      expect(result).not.toContain('10:30');
      expect(result).not.toContain('11:00');
      expect(result).not.toContain('12:00');
      expect(result).not.toContain('13:00');
      expect(result).not.toContain('13:30');
      
      // Should include slots outside the buffer
      expect(result).toContain('09:00');
      expect(result).toContain('10:15');
      expect(result).toContain('13:45');
      expect(result).toContain('17:00');
    });

    it('should exclude past time slots for today', async () => {
      const today = new Date();
      const input: GetAvailableTimeSlotsInput = {
        agent_id: testAgentId,
        date: today
      };

      const result = await getAvailableTimeSlots(input);
      
      // Should only include future time slots
      const now = today.getHours() * 60 + today.getMinutes();
      result.forEach(slot => {
        const [hours, minutes] = slot.split(':').map(Number);
        const slotTime = hours * 60 + minutes;
        expect(slotTime).toBeGreaterThan(now);
      });
    });
  });

  describe('updateReservationStatus', () => {
    let reservationId: number;

    beforeEach(async () => {
      const reservation = await db.insert(reservationsTable)
        .values({
          client_id: testClientId,
          unit_id: testUnitId,
          agent_id: testAgentId,
          reservation_date: new Date('2024-12-25'),
          reservation_time: '10:00',
          status: 'pending',
          notes: 'Test reservation'
        })
        .returning()
        .execute();
      reservationId = reservation[0].id;
    });

    it('should update reservation status successfully', async () => {
      const input: UpdateReservationStatusInput = {
        id: reservationId,
        status: 'confirmed',
        cancellation_reason: null
      };

      const result = await updateReservationStatus(input);
      
      expect(result.id).toEqual(reservationId);
      expect(result.status).toEqual('confirmed');
      expect(result.updated_at).toBeInstanceOf(Date);
    });

    it('should update unit status to available when reservation is cancelled', async () => {
      const input: UpdateReservationStatusInput = {
        id: reservationId,
        status: 'cancelled',
        cancellation_reason: 'Client changed mind'
      };

      await updateReservationStatus(input);

      const unit = await db.select()
        .from(unitsTable)
        .where(eq(unitsTable.id, testUnitId))
        .execute();

      expect(unit[0].status).toEqual('available');
    });

    it('should throw error for non-existent reservation', async () => {
      const input: UpdateReservationStatusInput = {
        id: 99999,
        status: 'confirmed',
        cancellation_reason: null
      };

      await expect(updateReservationStatus(input)).rejects.toThrow(/Reservation with ID 99999 not found/i);
    });
  });

  describe('cancelReservation', () => {
    let reservationId: number;

    beforeEach(async () => {
      const reservation = await db.insert(reservationsTable)
        .values({
          client_id: testClientId,
          unit_id: testUnitId,
          agent_id: testAgentId,
          reservation_date: new Date('2024-12-25'),
          reservation_time: '10:00',
          status: 'pending',
          notes: 'Test reservation'
        })
        .returning()
        .execute();
      reservationId = reservation[0].id;
    });

    it('should cancel reservation and update unit status', async () => {
      const result = await cancelReservation(reservationId, 'Client requested cancellation');
      
      expect(result.status).toEqual('cancelled');
      expect(result.cancellation_reason).toEqual('Client requested cancellation');

      // Check unit status was reverted
      const unit = await db.select()
        .from(unitsTable)
        .where(eq(unitsTable.id, testUnitId))
        .execute();

      expect(unit[0].status).toEqual('available');
    });
  });
});
