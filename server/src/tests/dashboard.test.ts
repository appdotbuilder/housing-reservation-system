
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { 
  usersTable,
  propertiesTable, 
  blocksTable,
  unitsTable, 
  agentsTable,
  clientsTable,
  reservationsTable, 
  bookingsTable 
} from '../db/schema';
import { getDashboardStats } from '../handlers/dashboard';

describe('getDashboardStats', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return zero stats for empty database', async () => {
    const stats = await getDashboardStats();

    expect(stats.total_properties).toEqual(0);
    expect(stats.total_units).toEqual(0);
    expect(stats.available_units).toEqual(0);
    expect(stats.reserved_units).toEqual(0);
    expect(stats.booked_units).toEqual(0);
    expect(stats.sold_units).toEqual(0);
    expect(stats.total_reservations).toEqual(0);
    expect(stats.pending_reservations).toEqual(0);
    expect(stats.total_bookings).toEqual(0);
    expect(stats.pending_bookings).toEqual(0);
    expect(stats.kpr_process_bookings).toEqual(0);
    expect(stats.successful_bookings).toEqual(0);
    expect(stats.total_clients).toEqual(0);
    expect(stats.total_agents).toEqual(0);
  });

  it('should calculate correct stats with sample data', async () => {
    // Create test users
    const adminUser = await db.insert(usersTable).values({
      email: 'admin@test.com',
      password: 'password123',
      full_name: 'Admin User',
      phone: '123456789',
      role: 'admin'
    }).returning().execute();

    const agentUser = await db.insert(usersTable).values({
      email: 'agent@test.com',
      password: 'password123',
      full_name: 'Agent User',
      phone: '987654321',
      role: 'agent'
    }).returning().execute();

    const clientUser = await db.insert(usersTable).values({
      email: 'client@test.com',
      password: 'password123',
      full_name: 'Client User',
      phone: '555555555',
      role: 'client'
    }).returning().execute();

    // Create test properties
    const property1 = await db.insert(propertiesTable).values({
      name: 'Test Property 1',
      description: 'A test property',
      location: 'Test Location 1',
      developer: 'Test Developer',
      is_active: true
    }).returning().execute();

    const property2 = await db.insert(propertiesTable).values({
      name: 'Test Property 2',
      description: 'Another test property',
      location: 'Test Location 2',
      developer: 'Test Developer',
      is_active: true
    }).returning().execute();

    // Create inactive property (should not be counted)
    await db.insert(propertiesTable).values({
      name: 'Inactive Property',
      description: 'An inactive property',
      location: 'Test Location',
      developer: 'Test Developer',
      is_active: false
    }).returning().execute();

    // Create test blocks
    const block1 = await db.insert(blocksTable).values({
      property_id: property1[0].id,
      block_name: 'Block A',
      total_units: 10
    }).returning().execute();

    const block2 = await db.insert(blocksTable).values({
      property_id: property2[0].id,
      block_name: 'Block B',
      total_units: 5
    }).returning().execute();

    // Create test units with different statuses
    const unit1 = await db.insert(unitsTable).values({
      block_id: block1[0].id,
      unit_number: 'A-001',
      unit_type: 'Type A',
      land_area: '100.00',
      building_area: '80.00',
      bedrooms: 2,
      bathrooms: 1,
      price: '500000000.00',
      status: 'available'
    }).returning().execute();

    const unit2 = await db.insert(unitsTable).values({
      block_id: block1[0].id,
      unit_number: 'A-002',
      unit_type: 'Type A',
      land_area: '100.00',
      building_area: '80.00',
      bedrooms: 2,
      bathrooms: 1,
      price: '500000000.00',
      status: 'reserved'
    }).returning().execute();

    const unit3 = await db.insert(unitsTable).values({
      block_id: block2[0].id,
      unit_number: 'B-001',
      unit_type: 'Type B',
      land_area: '120.00',
      building_area: '90.00',
      bedrooms: 3,
      bathrooms: 2,
      price: '600000000.00',
      status: 'booked'
    }).returning().execute();

    await db.insert(unitsTable).values({
      block_id: block2[0].id,
      unit_number: 'B-002',
      unit_type: 'Type B',
      land_area: '120.00',
      building_area: '90.00',
      bedrooms: 3,
      bathrooms: 2,
      price: '600000000.00',
      status: 'sold'
    }).returning().execute();

    // Create test agent and client
    const agent = await db.insert(agentsTable).values({
      user_id: agentUser[0].id,
      agent_code: 'AGT001',
      bio: 'Test agent bio',
      is_active: true
    }).returning().execute();

    // Create inactive agent (should not be counted)
    await db.insert(agentsTable).values({
      user_id: adminUser[0].id,
      agent_code: 'AGT002',
      bio: 'Inactive agent',
      is_active: false
    }).returning().execute();

    const client = await db.insert(clientsTable).values({
      user_id: clientUser[0].id,
      ktp_number: '1234567890123456',
      address: 'Test Address',
      occupation: 'Test Job',
      monthly_income: '10000000.00'
    }).returning().execute();

    // Create test reservations
    const reservation1 = await db.insert(reservationsTable).values({
      client_id: client[0].id,
      unit_id: unit1[0].id,
      agent_id: agent[0].id,
      reservation_date: new Date(),
      reservation_time: '10:00',
      status: 'pending',
      notes: 'Test reservation'
    }).returning().execute();

    await db.insert(reservationsTable).values({
      client_id: client[0].id,
      unit_id: unit2[0].id,
      agent_id: agent[0].id,
      reservation_date: new Date(),
      reservation_time: '14:00',
      status: 'confirmed',
      notes: 'Another test reservation'
    }).returning().execute();

    // Create test bookings with different statuses
    await db.insert(bookingsTable).values({
      reservation_id: reservation1[0].id,
      client_id: client[0].id,
      unit_id: unit1[0].id,
      payment_method: 'cash',
      booking_fee: '50000000.00',
      total_price: '500000000.00',
      status: 'pending'
    }).returning().execute();

    await db.insert(bookingsTable).values({
      reservation_id: reservation1[0].id,
      client_id: client[0].id,
      unit_id: unit2[0].id,
      payment_method: 'kpr',
      booking_fee: '60000000.00',
      total_price: '600000000.00',
      status: 'kpr_process'
    }).returning().execute();

    await db.insert(bookingsTable).values({
      reservation_id: reservation1[0].id,
      client_id: client[0].id,
      unit_id: unit3[0].id,
      payment_method: 'installment',
      booking_fee: '70000000.00',
      total_price: '700000000.00',
      status: 'successful'
    }).returning().execute();

    // Test the stats calculation
    const stats = await getDashboardStats();

    expect(stats.total_properties).toEqual(2); // Only active properties
    expect(stats.total_units).toEqual(4);
    expect(stats.available_units).toEqual(1);
    expect(stats.reserved_units).toEqual(1);
    expect(stats.booked_units).toEqual(1);
    expect(stats.sold_units).toEqual(1);
    expect(stats.total_reservations).toEqual(2);
    expect(stats.pending_reservations).toEqual(1);
    expect(stats.total_bookings).toEqual(3);
    expect(stats.pending_bookings).toEqual(1);
    expect(stats.kpr_process_bookings).toEqual(1);
    expect(stats.successful_bookings).toEqual(1);
    expect(stats.total_clients).toEqual(1);
    expect(stats.total_agents).toEqual(1); // Only active agents
  });

  it('should handle missing status counts gracefully', async () => {
    // Create basic data without all statuses
    const user = await db.insert(usersTable).values({
      email: 'test@test.com',
      password: 'password123',
      full_name: 'Test User',
      phone: '123456789',
      role: 'admin'
    }).returning().execute();

    const property = await db.insert(propertiesTable).values({
      name: 'Test Property',
      description: 'A test property',
      location: 'Test Location',
      developer: 'Test Developer',
      is_active: true
    }).returning().execute();

    const block = await db.insert(blocksTable).values({
      property_id: property[0].id,
      block_name: 'Block A',
      total_units: 1
    }).returning().execute();

    // Only create available unit
    await db.insert(unitsTable).values({
      block_id: block[0].id,
      unit_number: 'A-001',
      unit_type: 'Type A',
      land_area: '100.00',
      building_area: '80.00',
      bedrooms: 2,
      bathrooms: 1,
      price: '500000000.00',
      status: 'available'
    }).returning().execute();

    const stats = await getDashboardStats();

    expect(stats.total_properties).toEqual(1);
    expect(stats.total_units).toEqual(1);
    expect(stats.available_units).toEqual(1);
    expect(stats.reserved_units).toEqual(0); // Missing status should be 0
    expect(stats.booked_units).toEqual(0);
    expect(stats.sold_units).toEqual(0);
    expect(stats.pending_bookings).toEqual(0); // Missing booking status should be 0
    expect(stats.kpr_process_bookings).toEqual(0);
    expect(stats.successful_bookings).toEqual(0);
  });
});
