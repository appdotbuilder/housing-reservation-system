
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { clientsTable, usersTable } from '../db/schema';
import { type CreateClientInput, type CreateUserInput } from '../schema';
import { createClient, getClients, getClientById, getClientByUserId, updateClient } from '../handlers/clients';
import { eq } from 'drizzle-orm';

// Test data
const testUser: CreateUserInput = {
  email: 'client@test.com',
  password: 'password123',
  full_name: 'Test Client User',
  phone: '081234567890',
  role: 'client'
};

const testClientInput: CreateClientInput = {
  user_id: 1, // Will be set after user creation
  ktp_number: '1234567890123456',
  ktp_image: 'https://example.com/ktp.jpg',
  address: '123 Test Street, Test City',
  occupation: 'Software Engineer',
  monthly_income: 10000000
};

describe('Client Handlers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  describe('createClient', () => {
    it('should create a client successfully', async () => {
      // Create prerequisite user first
      const userResult = await db.insert(usersTable)
        .values(testUser)
        .returning()
        .execute();
      
      const userId = userResult[0].id;
      const clientInput = { ...testClientInput, user_id: userId };

      const result = await createClient(clientInput);

      // Verify all fields are correctly set
      expect(result.user_id).toBe(userId);
      expect(result.ktp_number).toBe('1234567890123456');
      expect(result.ktp_image).toBe('https://example.com/ktp.jpg');
      expect(result.address).toBe('123 Test Street, Test City');
      expect(result.occupation).toBe('Software Engineer');
      expect(result.monthly_income).toBe(10000000);
      expect(typeof result.monthly_income).toBe('number');
      expect(result.id).toBeDefined();
      expect(result.created_at).toBeInstanceOf(Date);
      expect(result.updated_at).toBeInstanceOf(Date);
    });

    it('should save client to database', async () => {
      // Create prerequisite user first
      const userResult = await db.insert(usersTable)
        .values(testUser)
        .returning()
        .execute();
      
      const userId = userResult[0].id;
      const clientInput = { ...testClientInput, user_id: userId };

      const result = await createClient(clientInput);

      // Verify data was saved to database
      const clients = await db.select()
        .from(clientsTable)
        .where(eq(clientsTable.id, result.id))
        .execute();

      expect(clients).toHaveLength(1);
      expect(clients[0].user_id).toBe(userId);
      expect(clients[0].ktp_number).toBe('1234567890123456');
      expect(parseFloat(clients[0].monthly_income!)).toBe(10000000);
    });

    it('should handle nullable fields correctly', async () => {
      // Create prerequisite user first
      const userResult = await db.insert(usersTable)
        .values(testUser)
        .returning()
        .execute();
      
      const userId = userResult[0].id;
      const clientInput: CreateClientInput = {
        user_id: userId,
        ktp_number: null,
        ktp_image: null,
        address: null,
        occupation: null,
        monthly_income: null
      };

      const result = await createClient(clientInput);

      expect(result.user_id).toBe(userId);
      expect(result.ktp_number).toBeNull();
      expect(result.ktp_image).toBeNull();
      expect(result.address).toBeNull();
      expect(result.occupation).toBeNull();
      expect(result.monthly_income).toBeNull();
    });

    it('should throw error when user does not exist', async () => {
      const clientInput = { ...testClientInput, user_id: 999 };

      await expect(createClient(clientInput)).rejects.toThrow(/user with id 999 not found/i);
    });
  });

  describe('getClients', () => {
    it('should return empty array when no clients exist', async () => {
      const result = await getClients();
      expect(result).toEqual([]);
    });

    it('should return all clients', async () => {
      // Create prerequisite users first
      const user1Result = await db.insert(usersTable)
        .values({ ...testUser, email: 'client1@test.com' })
        .returning()
        .execute();
      
      const user2Result = await db.insert(usersTable)
        .values({ ...testUser, email: 'client2@test.com' })
        .returning()
        .execute();

      // Create clients
      const client1Input = { ...testClientInput, user_id: user1Result[0].id };
      const client2Input = { ...testClientInput, user_id: user2Result[0].id, occupation: 'Doctor' };
      
      await createClient(client1Input);
      await createClient(client2Input);

      const result = await getClients();

      expect(result).toHaveLength(2);
      expect(result[0].user_id).toBe(user1Result[0].id);
      expect(result[1].user_id).toBe(user2Result[0].id);
      expect(result[1].occupation).toBe('Doctor');
      expect(typeof result[0].monthly_income).toBe('number');
      expect(typeof result[1].monthly_income).toBe('number');
    });
  });

  describe('getClientById', () => {
    it('should return null when client does not exist', async () => {
      const result = await getClientById(999);
      expect(result).toBeNull();
    });

    it('should return client when found', async () => {
      // Create prerequisite user first
      const userResult = await db.insert(usersTable)
        .values(testUser)
        .returning()
        .execute();
      
      const userId = userResult[0].id;
      const clientInput = { ...testClientInput, user_id: userId };
      const created = await createClient(clientInput);

      const result = await getClientById(created.id);

      expect(result).not.toBeNull();
      expect(result!.id).toBe(created.id);
      expect(result!.user_id).toBe(userId);
      expect(result!.occupation).toBe('Software Engineer');
      expect(typeof result!.monthly_income).toBe('number');
    });
  });

  describe('getClientByUserId', () => {
    it('should return null when client does not exist', async () => {
      const result = await getClientByUserId(999);
      expect(result).toBeNull();
    });

    it('should return client when found', async () => {
      // Create prerequisite user first
      const userResult = await db.insert(usersTable)
        .values(testUser)
        .returning()
        .execute();
      
      const userId = userResult[0].id;
      const clientInput = { ...testClientInput, user_id: userId };
      await createClient(clientInput);

      const result = await getClientByUserId(userId);

      expect(result).not.toBeNull();
      expect(result!.user_id).toBe(userId);
      expect(result!.occupation).toBe('Software Engineer');
      expect(typeof result!.monthly_income).toBe('number');
    });
  });

  describe('updateClient', () => {
    it('should update client successfully', async () => {
      // Create prerequisite user first
      const userResult = await db.insert(usersTable)
        .values(testUser)
        .returning()
        .execute();
      
      const userId = userResult[0].id;
      const clientInput = { ...testClientInput, user_id: userId };
      const created = await createClient(clientInput);

      const updateInput = {
        occupation: 'Senior Software Engineer',
        monthly_income: 15000000,
        address: '456 Updated Street'
      };

      const result = await updateClient(created.id, updateInput);

      expect(result.id).toBe(created.id);
      expect(result.occupation).toBe('Senior Software Engineer');
      expect(result.monthly_income).toBe(15000000);
      expect(result.address).toBe('456 Updated Street');
      expect(result.ktp_number).toBe(created.ktp_number); // Unchanged field
      expect(typeof result.monthly_income).toBe('number');
    });

    it('should update client with new user_id', async () => {
      // Create two prerequisite users
      const user1Result = await db.insert(usersTable)
        .values({ ...testUser, email: 'client1@test.com' })
        .returning()
        .execute();
      
      const user2Result = await db.insert(usersTable)
        .values({ ...testUser, email: 'client2@test.com' })
        .returning()
        .execute();

      const clientInput = { ...testClientInput, user_id: user1Result[0].id };
      const created = await createClient(clientInput);

      const result = await updateClient(created.id, { user_id: user2Result[0].id });

      expect(result.user_id).toBe(user2Result[0].id);
    });

    it('should throw error when client does not exist', async () => {
      await expect(updateClient(999, { occupation: 'Test' })).rejects.toThrow(/client with id 999 not found/i);
    });

    it('should throw error when new user_id does not exist', async () => {
      // Create prerequisite user first
      const userResult = await db.insert(usersTable)
        .values(testUser)
        .returning()
        .execute();
      
      const userId = userResult[0].id;
      const clientInput = { ...testClientInput, user_id: userId };
      const created = await createClient(clientInput);

      await expect(updateClient(created.id, { user_id: 999 })).rejects.toThrow(/user with id 999 not found/i);
    });
  });
});
