
import { db } from '../db';
import { bookingsTable, unitsTable, reservationsTable, clientsTable, usersTable, agentsTable } from '../db/schema';
import { type CreateBookingInput, type Booking, type UpdateBookingStatusInput, type GetClientBookingsInput } from '../schema';
import { eq, and } from 'drizzle-orm';

export async function createBooking(input: CreateBookingInput): Promise<Booking> {
  try {
    // First verify the reservation exists and is confirmed
    const reservation = await db.select()
      .from(reservationsTable)
      .where(eq(reservationsTable.id, input.reservation_id))
      .execute();

    if (reservation.length === 0) {
      throw new Error('Reservation not found');
    }

    if (reservation[0].status !== 'confirmed') {
      throw new Error('Only confirmed reservations can be booked');
    }

    // Verify client exists
    const client = await db.select()
      .from(clientsTable)
      .where(eq(clientsTable.id, input.client_id))
      .execute();

    if (client.length === 0) {
      throw new Error('Client not found');
    }

    // Verify unit exists and is reserved
    const unit = await db.select()
      .from(unitsTable)
      .where(eq(unitsTable.id, input.unit_id))
      .execute();

    if (unit.length === 0) {
      throw new Error('Unit not found');
    }

    if (unit[0].status !== 'reserved') {
      throw new Error('Unit must be reserved to create booking');
    }

    // Create the booking
    const result = await db.insert(bookingsTable)
      .values({
        reservation_id: input.reservation_id,
        client_id: input.client_id,
        unit_id: input.unit_id,
        payment_method: input.payment_method,
        booking_fee: input.booking_fee.toString(),
        total_price: input.total_price.toString(),
        status: 'pending',
        ktp_image: input.ktp_image,
        payment_proof: input.payment_proof
      })
      .returning()
      .execute();

    // Update unit status to 'booked'
    await db.update(unitsTable)
      .set({ 
        status: 'booked',
        updated_at: new Date()
      })
      .where(eq(unitsTable.id, input.unit_id))
      .execute();

    const booking = result[0];
    return {
      ...booking,
      booking_fee: parseFloat(booking.booking_fee),
      total_price: parseFloat(booking.total_price)
    };
  } catch (error) {
    console.error('Booking creation failed:', error);
    throw error;
  }
}

export async function getBookings(): Promise<Booking[]> {
  try {
    const results = await db.select()
      .from(bookingsTable)
      .execute();

    return results.map(booking => ({
      ...booking,
      booking_fee: parseFloat(booking.booking_fee),
      total_price: parseFloat(booking.total_price)
    }));
  } catch (error) {
    console.error('Failed to fetch bookings:', error);
    throw error;
  }
}

export async function getBookingById(id: number): Promise<Booking | null> {
  try {
    const results = await db.select()
      .from(bookingsTable)
      .where(eq(bookingsTable.id, id))
      .execute();

    if (results.length === 0) {
      return null;
    }

    const booking = results[0];
    return {
      ...booking,
      booking_fee: parseFloat(booking.booking_fee),
      total_price: parseFloat(booking.total_price)
    };
  } catch (error) {
    console.error('Failed to fetch booking by id:', error);
    throw error;
  }
}

export async function getClientBookings(input: GetClientBookingsInput): Promise<Booking[]> {
  try {
    // Verify client exists
    const client = await db.select()
      .from(clientsTable)
      .where(eq(clientsTable.id, input.client_id))
      .execute();

    if (client.length === 0) {
      throw new Error('Client not found');
    }

    const results = await db.select()
      .from(bookingsTable)
      .where(eq(bookingsTable.client_id, input.client_id))
      .execute();

    return results.map(booking => ({
      ...booking,
      booking_fee: parseFloat(booking.booking_fee),
      total_price: parseFloat(booking.total_price)
    }));
  } catch (error) {
    console.error('Failed to fetch client bookings:', error);
    throw error;
  }
}

export async function getPendingBookings(): Promise<Booking[]> {
  try {
    const results = await db.select()
      .from(bookingsTable)
      .where(eq(bookingsTable.status, 'pending'))
      .execute();

    return results.map(booking => ({
      ...booking,
      booking_fee: parseFloat(booking.booking_fee),
      total_price: parseFloat(booking.total_price)
    }));
  } catch (error) {
    console.error('Failed to fetch pending bookings:', error);
    throw error;
  }
}

export async function updateBookingStatus(input: UpdateBookingStatusInput): Promise<Booking> {
  try {
    // Verify booking exists
    const existingBooking = await db.select()
      .from(bookingsTable)
      .where(eq(bookingsTable.id, input.id))
      .execute();

    if (existingBooking.length === 0) {
      throw new Error('Booking not found');
    }

    const result = await db.update(bookingsTable)
      .set({
        status: input.status,
        admin_notes: input.admin_notes,
        cancellation_reason: input.cancellation_reason,
        updated_at: new Date()
      })
      .where(eq(bookingsTable.id, input.id))
      .returning()
      .execute();

    const booking = result[0];
    return {
      ...booking,
      booking_fee: parseFloat(booking.booking_fee),
      total_price: parseFloat(booking.total_price)
    };
  } catch (error) {
    console.error('Failed to update booking status:', error);
    throw error;
  }
}

export async function approveBooking(id: number, adminNotes?: string): Promise<Booking> {
  try {
    // Verify booking exists and is pending
    const existingBooking = await db.select()
      .from(bookingsTable)
      .where(eq(bookingsTable.id, id))
      .execute();

    if (existingBooking.length === 0) {
      throw new Error('Booking not found');
    }

    if (existingBooking[0].status !== 'pending') {
      throw new Error('Only pending bookings can be approved');
    }

    const result = await db.update(bookingsTable)
      .set({
        status: 'confirmed',
        admin_notes: adminNotes || null,
        updated_at: new Date()
      })
      .where(eq(bookingsTable.id, id))
      .returning()
      .execute();

    const booking = result[0];
    return {
      ...booking,
      booking_fee: parseFloat(booking.booking_fee),
      total_price: parseFloat(booking.total_price)
    };
  } catch (error) {
    console.error('Failed to approve booking:', error);
    throw error;
  }
}

export async function cancelBooking(id: number, reason: string): Promise<Booking> {
  try {
    // Get booking with unit info
    const existingBooking = await db.select()
      .from(bookingsTable)
      .where(eq(bookingsTable.id, id))
      .execute();

    if (existingBooking.length === 0) {
      throw new Error('Booking not found');
    }

    // Update booking status to cancelled
    const result = await db.update(bookingsTable)
      .set({
        status: 'cancelled',
        cancellation_reason: reason,
        updated_at: new Date()
      })
      .where(eq(bookingsTable.id, id))
      .returning()
      .execute();

    // Revert unit status back to available
    await db.update(unitsTable)
      .set({ 
        status: 'available',
        updated_at: new Date()
      })
      .where(eq(unitsTable.id, existingBooking[0].unit_id))
      .execute();

    const booking = result[0];
    return {
      ...booking,
      booking_fee: parseFloat(booking.booking_fee),
      total_price: parseFloat(booking.total_price)
    };
  } catch (error) {
    console.error('Failed to cancel booking:', error);
    throw error;
  }
}

export async function setBookingKprProcess(id: number, adminNotes?: string): Promise<Booking> {
  try {
    // Verify booking exists and is confirmed
    const existingBooking = await db.select()
      .from(bookingsTable)
      .where(eq(bookingsTable.id, id))
      .execute();

    if (existingBooking.length === 0) {
      throw new Error('Booking not found');
    }

    if (existingBooking[0].status !== 'confirmed') {
      throw new Error('Only confirmed bookings can be set to KPR process');
    }

    const result = await db.update(bookingsTable)
      .set({
        status: 'kpr_process',
        admin_notes: adminNotes || null,
        updated_at: new Date()
      })
      .where(eq(bookingsTable.id, id))
      .returning()
      .execute();

    const booking = result[0];
    return {
      ...booking,
      booking_fee: parseFloat(booking.booking_fee),
      total_price: parseFloat(booking.total_price)
    };
  } catch (error) {
    console.error('Failed to set booking to KPR process:', error);
    throw error;
  }
}

export async function setBookingSuccessful(id: number, adminNotes?: string): Promise<Booking> {
  try {
    // Get booking with unit info
    const existingBooking = await db.select()
      .from(bookingsTable)
      .where(eq(bookingsTable.id, id))
      .execute();

    if (existingBooking.length === 0) {
      throw new Error('Booking not found');
    }

    // Update booking status to successful
    const result = await db.update(bookingsTable)
      .set({
        status: 'successful',
        admin_notes: adminNotes || null,
        updated_at: new Date()
      })
      .where(eq(bookingsTable.id, id))
      .returning()
      .execute();

    // Update unit status to sold
    await db.update(unitsTable)
      .set({ 
        status: 'sold',
        updated_at: new Date()
      })
      .where(eq(unitsTable.id, existingBooking[0].unit_id))
      .execute();

    const booking = result[0];
    return {
      ...booking,
      booking_fee: parseFloat(booking.booking_fee),
      total_price: parseFloat(booking.total_price)
    };
  } catch (error) {
    console.error('Failed to set booking successful:', error);
    throw error;
  }
}
