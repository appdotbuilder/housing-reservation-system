
import { db } from '../db';
import { agentsTable, usersTable } from '../db/schema';
import { type CreateAgentInput, type Agent } from '../schema';
import { eq, and } from 'drizzle-orm';

export async function createAgent(input: CreateAgentInput): Promise<Agent> {
  try {
    // Verify user exists and has 'agent' role
    const user = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, input.user_id))
      .execute();

    if (user.length === 0) {
      throw new Error('User not found');
    }

    if (user[0].role !== 'agent') {
      throw new Error('User must have agent role');
    }

    // Check if agent already exists for this user
    const existingAgent = await db.select()
      .from(agentsTable)
      .where(eq(agentsTable.user_id, input.user_id))
      .execute();

    if (existingAgent.length > 0) {
      throw new Error('Agent profile already exists for this user');
    }

    // Insert agent record
    const result = await db.insert(agentsTable)
      .values({
        user_id: input.user_id,
        agent_code: input.agent_code,
        bio: input.bio,
        profile_image: input.profile_image,
        is_active: input.is_active
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Agent creation failed:', error);
    throw error;
  }
}

export async function getAgents(): Promise<Agent[]> {
  try {
    const result = await db.select()
      .from(agentsTable)
      .where(eq(agentsTable.is_active, true))
      .execute();

    return result;
  } catch (error) {
    console.error('Get agents failed:', error);
    throw error;
  }
}

export async function getAgentById(id: number): Promise<Agent | null> {
  try {
    const result = await db.select()
      .from(agentsTable)
      .where(eq(agentsTable.id, id))
      .execute();

    return result.length > 0 ? result[0] : null;
  } catch (error) {
    console.error('Get agent by ID failed:', error);
    throw error;
  }
}

export async function updateAgent(id: number, input: Partial<CreateAgentInput>): Promise<Agent> {
  try {
    // Verify agent exists
    const existingAgent = await db.select()
      .from(agentsTable)
      .where(eq(agentsTable.id, id))
      .execute();

    if (existingAgent.length === 0) {
      throw new Error('Agent not found');
    }

    // If user_id is being updated, verify the new user exists and has agent role
    if (input.user_id && input.user_id !== existingAgent[0].user_id) {
      const user = await db.select()
        .from(usersTable)
        .where(eq(usersTable.id, input.user_id))
        .execute();

      if (user.length === 0) {
        throw new Error('User not found');
      }

      if (user[0].role !== 'agent') {
        throw new Error('User must have agent role');
      }

      // Check if another agent already exists for this user
      const existingAgentForUser = await db.select()
        .from(agentsTable)
        .where(and(
          eq(agentsTable.user_id, input.user_id),
          eq(agentsTable.id, id)
        ))
        .execute();

      if (existingAgentForUser.length === 0) {
        // Check if any other agent has this user_id
        const otherAgent = await db.select()
          .from(agentsTable)
          .where(eq(agentsTable.user_id, input.user_id))
          .execute();

        if (otherAgent.length > 0) {
          throw new Error('Agent profile already exists for this user');
        }
      }
    }

    // Update agent record
    const result = await db.update(agentsTable)
      .set({
        ...input,
        updated_at: new Date()
      })
      .where(eq(agentsTable.id, id))
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Agent update failed:', error);
    throw error;
  }
}

export async function deleteAgent(id: number): Promise<boolean> {
  try {
    // Verify agent exists
    const existingAgent = await db.select()
      .from(agentsTable)
      .where(eq(agentsTable.id, id))
      .execute();

    if (existingAgent.length === 0) {
      throw new Error('Agent not found');
    }

    // Soft delete by setting is_active to false
    await db.update(agentsTable)
      .set({
        is_active: false,
        updated_at: new Date()
      })
      .where(eq(agentsTable.id, id))
      .execute();

    return true;
  } catch (error) {
    console.error('Agent deletion failed:', error);
    throw error;
  }
}
