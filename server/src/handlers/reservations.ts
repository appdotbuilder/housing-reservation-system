
import { db } from '../db';
import { reservationsTable, unitsTable, clientsTable, agentsTable, usersTable } from '../db/schema';
import { type CreateReservationInput, type Reservation, type UpdateReservationStatusInput, type GetAvailableTimeSlotsInput, type GetClientReservationsInput } from '../schema';
import { eq, and, gte, lte, SQL } from 'drizzle-orm';

export async function createReservation(input: CreateReservationInput): Promise<Reservation> {
  try {
    // Verify that client, unit, and agent exist
    const client = await db.select().from(clientsTable).where(eq(clientsTable.id, input.client_id)).execute();
    if (client.length === 0) {
      throw new Error(`Client with ID ${input.client_id} not found`);
    }

    const unit = await db.select().from(unitsTable).where(eq(unitsTable.id, input.unit_id)).execute();
    if (unit.length === 0) {
      throw new Error(`Unit with ID ${input.unit_id} not found`);
    }

    const agent = await db.select().from(agentsTable).where(eq(agentsTable.id, input.agent_id)).execute();
    if (agent.length === 0) {
      throw new Error(`Agent with ID ${input.agent_id} not found`);
    }

    // Check if unit is available
    if (unit[0].status !== 'available') {
      throw new Error(`Unit is not available for reservation. Current status: ${unit[0].status}`);
    }

    // Create reservation
    const result = await db.insert(reservationsTable)
      .values({
        client_id: input.client_id,
        unit_id: input.unit_id,
        agent_id: input.agent_id,
        reservation_date: input.reservation_date,
        reservation_time: input.reservation_time,
        status: 'pending',
        notes: input.notes
      })
      .returning()
      .execute();

    // Update unit status to reserved
    await db.update(unitsTable)
      .set({ status: 'reserved', updated_at: new Date() })
      .where(eq(unitsTable.id, input.unit_id))
      .execute();

    return result[0];
  } catch (error) {
    console.error('Reservation creation failed:', error);
    throw error;
  }
}

export async function getReservations(): Promise<Reservation[]> {
  try {
    const result = await db.select()
      .from(reservationsTable)
      .execute();

    return result;
  } catch (error) {
    console.error('Failed to fetch reservations:', error);
    throw error;
  }
}

export async function getReservationById(id: number): Promise<Reservation | null> {
  try {
    const result = await db.select()
      .from(reservationsTable)
      .where(eq(reservationsTable.id, id))
      .execute();

    return result.length > 0 ? result[0] : null;
  } catch (error) {
    console.error('Failed to fetch reservation by ID:', error);
    throw error;
  }
}

export async function getClientReservations(input: GetClientReservationsInput): Promise<Reservation[]> {
  try {
    const result = await db.select()
      .from(reservationsTable)
      .where(eq(reservationsTable.client_id, input.client_id))
      .execute();

    return result;
  } catch (error) {
    console.error('Failed to fetch client reservations:', error);
    throw error;
  }
}

export async function getAvailableTimeSlots(input: GetAvailableTimeSlotsInput): Promise<string[]> {
  try {
    const allTimeSlots = [
      '09:00', '09:15', '09:30', '09:45',
      '10:00', '10:15', '10:30', '10:45',
      '11:00', '11:15', '11:30', '11:45',
      '12:00', '12:15', '12:30', '12:45',
      '13:00', '13:15', '13:30', '13:45',
      '14:00', '14:15', '14:30', '14:45',
      '15:00', '15:15', '15:30', '15:45',
      '16:00', '16:15', '16:30', '16:45',
      '17:00'
    ];

    // Get existing reservations for the agent on the specified date
    const reservations = await db.select()
      .from(reservationsTable)
      .where(
        and(
          eq(reservationsTable.agent_id, input.agent_id),
          eq(reservationsTable.reservation_date, input.date)
        )
      )
      .execute();

    // Filter out past time slots if the date is today
    const now = new Date();
    const requestedDate = new Date(input.date);
    const isToday = requestedDate.toDateString() === now.toDateString();

    let availableSlots = allTimeSlots;

    if (isToday) {
      const currentTime = now.getHours() * 60 + now.getMinutes();
      availableSlots = allTimeSlots.filter(slot => {
        const [hours, minutes] = slot.split(':').map(Number);
        const slotTime = hours * 60 + minutes;
        return slotTime > currentTime;
      });
    }

    // Remove slots that conflict with existing reservations (1.5 hour buffer)
    const blockedSlots = new Set<string>();
    
    reservations.forEach(reservation => {
      const [reservedHours, reservedMinutes] = reservation.reservation_time.split(':').map(Number);
      const reservedTime = reservedHours * 60 + reservedMinutes;
      
      // Block 1.5 hours (90 minutes) around each reservation
      const bufferMinutes = 90;
      const startBlock = reservedTime - bufferMinutes;
      const endBlock = reservedTime + bufferMinutes;
      
      allTimeSlots.forEach(slot => {
        const [hours, minutes] = slot.split(':').map(Number);
        const slotTime = hours * 60 + minutes;
        
        if (slotTime >= startBlock && slotTime <= endBlock) {
          blockedSlots.add(slot);
        }
      });
    });

    return availableSlots.filter(slot => !blockedSlots.has(slot));
  } catch (error) {
    console.error('Failed to get available time slots:', error);
    throw error;
  }
}

export async function updateReservationStatus(input: UpdateReservationStatusInput): Promise<Reservation> {
  try {
    // Get current reservation to check unit status changes needed
    const currentReservation = await db.select()
      .from(reservationsTable)
      .where(eq(reservationsTable.id, input.id))
      .execute();

    if (currentReservation.length === 0) {
      throw new Error(`Reservation with ID ${input.id} not found`);
    }

    // Update reservation
    const result = await db.update(reservationsTable)
      .set({
        status: input.status,
        cancellation_reason: input.cancellation_reason,
        updated_at: new Date()
      })
      .where(eq(reservationsTable.id, input.id))
      .returning()
      .execute();

    // Handle unit status changes based on reservation status
    const reservation = currentReservation[0];
    if (input.status === 'cancelled') {
      // Revert unit status to available when reservation is cancelled
      await db.update(unitsTable)
        .set({ status: 'available', updated_at: new Date() })
        .where(eq(unitsTable.id, reservation.unit_id))
        .execute();
    }

    return result[0];
  } catch (error) {
    console.error('Failed to update reservation status:', error);
    throw error;
  }
}

export async function cancelReservation(id: number, reason: string): Promise<Reservation> {
  try {
    return await updateReservationStatus({
      id,
      status: 'cancelled',
      cancellation_reason: reason
    });
  } catch (error) {
    console.error('Failed to cancel reservation:', error);
    throw error;
  }
}
