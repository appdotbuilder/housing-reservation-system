
import { db } from '../db';
import { clientsTable, usersTable } from '../db/schema';
import { type CreateClientInput, type Client } from '../schema';
import { eq } from 'drizzle-orm';

export async function createClient(input: CreateClientInput): Promise<Client> {
  try {
    // Verify user exists first to avoid foreign key constraint violation
    const user = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, input.user_id))
      .execute();

    if (user.length === 0) {
      throw new Error(`User with id ${input.user_id} not found`);
    }

    // Insert client record
    const result = await db.insert(clientsTable)
      .values({
        user_id: input.user_id,
        ktp_number: input.ktp_number,
        ktp_image: input.ktp_image,
        address: input.address,
        occupation: input.occupation,
        monthly_income: input.monthly_income ? input.monthly_income.toString() : null
      })
      .returning()
      .execute();

    // Convert numeric fields back to numbers before returning
    const client = result[0];
    return {
      ...client,
      monthly_income: client.monthly_income ? parseFloat(client.monthly_income) : null
    };
  } catch (error) {
    console.error('Client creation failed:', error);
    throw error;
  }
}

export async function getClients(): Promise<Client[]> {
  try {
    const results = await db.select()
      .from(clientsTable)
      .execute();

    // Convert numeric fields back to numbers
    return results.map(client => ({
      ...client,
      monthly_income: client.monthly_income ? parseFloat(client.monthly_income) : null
    }));
  } catch (error) {
    console.error('Get clients failed:', error);
    throw error;
  }
}

export async function getClientById(id: number): Promise<Client | null> {
  try {
    const results = await db.select()
      .from(clientsTable)
      .where(eq(clientsTable.id, id))
      .execute();

    if (results.length === 0) {
      return null;
    }

    // Convert numeric fields back to numbers
    const client = results[0];
    return {
      ...client,
      monthly_income: client.monthly_income ? parseFloat(client.monthly_income) : null
    };
  } catch (error) {
    console.error('Get client by id failed:', error);
    throw error;
  }
}

export async function getClientByUserId(userId: number): Promise<Client | null> {
  try {
    const results = await db.select()
      .from(clientsTable)
      .where(eq(clientsTable.user_id, userId))
      .execute();

    if (results.length === 0) {
      return null;
    }

    // Convert numeric fields back to numbers
    const client = results[0];
    return {
      ...client,
      monthly_income: client.monthly_income ? parseFloat(client.monthly_income) : null
    };
  } catch (error) {
    console.error('Get client by user id failed:', error);
    throw error;
  }
}

export async function updateClient(id: number, input: Partial<CreateClientInput>): Promise<Client> {
  try {
    // Verify client exists first
    const existingClient = await getClientById(id);
    if (!existingClient) {
      throw new Error(`Client with id ${id} not found`);
    }

    // If user_id is being updated, verify the new user exists
    if (input.user_id && input.user_id !== existingClient.user_id) {
      const user = await db.select()
        .from(usersTable)
        .where(eq(usersTable.id, input.user_id))
        .execute();

      if (user.length === 0) {
        throw new Error(`User with id ${input.user_id} not found`);
      }
    }

    // Update client record
    const result = await db.update(clientsTable)
      .set({
        ...input,
        monthly_income: input.monthly_income ? input.monthly_income.toString() : undefined,
        updated_at: new Date()
      })
      .where(eq(clientsTable.id, id))
      .returning()
      .execute();

    // Convert numeric fields back to numbers before returning
    const client = result[0];
    return {
      ...client,
      monthly_income: client.monthly_income ? parseFloat(client.monthly_income) : null
    };
  } catch (error) {
    console.error('Update client failed:', error);
    throw error;
  }
}
