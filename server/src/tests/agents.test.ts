
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { agentsTable, usersTable } from '../db/schema';
import { type CreateAgentInput, type CreateUserInput } from '../schema';
import { createAgent, getAgents, getAgentById, updateAgent, deleteAgent } from '../handlers/agents';
import { eq } from 'drizzle-orm';

// Test user data
const testUser: CreateUserInput = {
  email: 'agent@test.com',
  password: 'password123',
  full_name: 'Test Agent User',
  phone: '+1234567890',
  role: 'agent'
};

const testClientUser: CreateUserInput = {
  email: 'client@test.com',
  password: 'password123',
  full_name: 'Test Client User',
  phone: '+1234567891',
  role: 'client'
};

// Test agent data
const testAgentInput: CreateAgentInput = {
  user_id: 1,
  agent_code: 'AGT001',
  bio: 'Experienced real estate agent',
  profile_image: 'https://example.com/profile.jpg',
  is_active: true
};

describe('createAgent', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create an agent', async () => {
    // Create user first
    const userResult = await db.insert(usersTable)
      .values(testUser)
      .returning()
      .execute();

    const input = { ...testAgentInput, user_id: userResult[0].id };
    const result = await createAgent(input);

    expect(result.id).toBeDefined();
    expect(result.user_id).toEqual(userResult[0].id);
    expect(result.agent_code).toEqual('AGT001');
    expect(result.bio).toEqual('Experienced real estate agent');
    expect(result.profile_image).toEqual('https://example.com/profile.jpg');
    expect(result.is_active).toEqual(true);
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save agent to database', async () => {
    // Create user first
    const userResult = await db.insert(usersTable)
      .values(testUser)
      .returning()
      .execute();

    const input = { ...testAgentInput, user_id: userResult[0].id };
    const result = await createAgent(input);

    const agents = await db.select()
      .from(agentsTable)
      .where(eq(agentsTable.id, result.id))
      .execute();

    expect(agents).toHaveLength(1);
    expect(agents[0].user_id).toEqual(userResult[0].id);
    expect(agents[0].agent_code).toEqual('AGT001');
    expect(agents[0].bio).toEqual('Experienced real estate agent');
    expect(agents[0].is_active).toEqual(true);
  });

  it('should throw error if user does not exist', async () => {
    const input = { ...testAgentInput, user_id: 999 };
    
    await expect(createAgent(input)).rejects.toThrow(/user not found/i);
  });

  it('should throw error if user is not an agent', async () => {
    // Create client user
    const userResult = await db.insert(usersTable)
      .values(testClientUser)
      .returning()
      .execute();

    const input = { ...testAgentInput, user_id: userResult[0].id };
    
    await expect(createAgent(input)).rejects.toThrow(/user must have agent role/i);
  });

  it('should throw error if agent profile already exists for user', async () => {
    // Create user
    const userResult = await db.insert(usersTable)
      .values(testUser)
      .returning()
      .execute();

    // Create first agent
    const input = { ...testAgentInput, user_id: userResult[0].id };
    await createAgent(input);

    // Try to create another agent for same user
    const duplicateInput = { 
      ...testAgentInput, 
      user_id: userResult[0].id,
      agent_code: 'AGT002'
    };
    
    await expect(createAgent(duplicateInput)).rejects.toThrow(/agent profile already exists/i);
  });
});

describe('getAgents', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return all active agents', async () => {
    // Create users
    const user1Result = await db.insert(usersTable)
      .values(testUser)
      .returning()
      .execute();
    
    const user2Result = await db.insert(usersTable)
      .values({ ...testUser, email: 'agent2@test.com' })
      .returning()
      .execute();

    // Create agents - one active, one inactive
    await createAgent({ ...testAgentInput, user_id: user1Result[0].id });
    await createAgent({ 
      ...testAgentInput, 
      user_id: user2Result[0].id,
      agent_code: 'AGT002',
      is_active: false
    });

    const result = await getAgents();

    expect(result).toHaveLength(1);
    expect(result[0].is_active).toEqual(true);
    expect(result[0].agent_code).toEqual('AGT001');
  });

  it('should return empty array when no active agents', async () => {
    const result = await getAgents();
    expect(result).toHaveLength(0);
  });
});

describe('getAgentById', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return agent by id', async () => {
    // Create user and agent
    const userResult = await db.insert(usersTable)
      .values(testUser)
      .returning()
      .execute();

    const agent = await createAgent({ ...testAgentInput, user_id: userResult[0].id });
    const result = await getAgentById(agent.id);

    expect(result).not.toBeNull();
    expect(result!.id).toEqual(agent.id);
    expect(result!.agent_code).toEqual('AGT001');
    expect(result!.bio).toEqual('Experienced real estate agent');
  });

  it('should return null for non-existent agent', async () => {
    const result = await getAgentById(999);
    expect(result).toBeNull();
  });
});

describe('updateAgent', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update agent', async () => {
    // Create user and agent
    const userResult = await db.insert(usersTable)
      .values(testUser)
      .returning()
      .execute();

    const agent = await createAgent({ ...testAgentInput, user_id: userResult[0].id });
    
    const updateInput = {
      bio: 'Updated bio',
      profile_image: 'https://example.com/new-profile.jpg'
    };

    const result = await updateAgent(agent.id, updateInput);

    expect(result.id).toEqual(agent.id);
    expect(result.bio).toEqual('Updated bio');
    expect(result.profile_image).toEqual('https://example.com/new-profile.jpg');
    expect(result.agent_code).toEqual('AGT001'); // Should remain unchanged
    expect(result.updated_at.getTime()).toBeGreaterThan(result.created_at.getTime());
  });

  it('should throw error for non-existent agent', async () => {
    const updateInput = { bio: 'Updated bio' };
    
    await expect(updateAgent(999, updateInput)).rejects.toThrow(/agent not found/i);
  });

  it('should update user_id if new user exists and has agent role', async () => {
    // Create two agent users
    const user1Result = await db.insert(usersTable)
      .values(testUser)
      .returning()
      .execute();

    const user2Result = await db.insert(usersTable)
      .values({ ...testUser, email: 'agent2@test.com' })
      .returning()
      .execute();

    // Create agent for first user
    const agent = await createAgent({ ...testAgentInput, user_id: user1Result[0].id });
    
    // Update to second user
    const result = await updateAgent(agent.id, { user_id: user2Result[0].id });

    expect(result.user_id).toEqual(user2Result[0].id);
  });

  it('should throw error when updating to non-existent user', async () => {
    // Create user and agent
    const userResult = await db.insert(usersTable)
      .values(testUser)
      .returning()
      .execute();

    const agent = await createAgent({ ...testAgentInput, user_id: userResult[0].id });
    
    await expect(updateAgent(agent.id, { user_id: 999 })).rejects.toThrow(/user not found/i);
  });

  it('should throw error when updating to user with non-agent role', async () => {
    // Create agent user and client user
    const agentUserResult = await db.insert(usersTable)
      .values(testUser)
      .returning()
      .execute();

    const clientUserResult = await db.insert(usersTable)
      .values(testClientUser)
      .returning()
      .execute();

    // Create agent
    const agent = await createAgent({ ...testAgentInput, user_id: agentUserResult[0].id });
    
    await expect(updateAgent(agent.id, { user_id: clientUserResult[0].id }))
      .rejects.toThrow(/user must have agent role/i);
  });
});

describe('deleteAgent', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should soft delete agent', async () => {
    // Create user and agent
    const userResult = await db.insert(usersTable)
      .values(testUser)
      .returning()
      .execute();

    const agent = await createAgent({ ...testAgentInput, user_id: userResult[0].id });
    const result = await deleteAgent(agent.id);

    expect(result).toEqual(true);

    // Verify agent is still in database but inactive
    const agents = await db.select()
      .from(agentsTable)
      .where(eq(agentsTable.id, agent.id))
      .execute();

    expect(agents).toHaveLength(1);
    expect(agents[0].is_active).toEqual(false);
  });

  it('should throw error for non-existent agent', async () => {
    await expect(deleteAgent(999)).rejects.toThrow(/agent not found/i);
  });

  it('should not return soft deleted agent in getAgents', async () => {
    // Create user and agent
    const userResult = await db.insert(usersTable)
      .values(testUser)
      .returning()
      .execute();

    const agent = await createAgent({ ...testAgentInput, user_id: userResult[0].id });
    
    // Verify agent appears in getAgents
    let agents = await getAgents();
    expect(agents).toHaveLength(1);

    // Delete agent
    await deleteAgent(agent.id);

    // Verify agent no longer appears in getAgents
    agents = await getAgents();
    expect(agents).toHaveLength(0);
  });
});
