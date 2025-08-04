
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable } from '../db/schema';
import { type CreateUserInput, type LoginInput } from '../schema';
import { createUser, loginUser, getCurrentUser } from '../handlers/auth';
import { eq } from 'drizzle-orm';

// Test user input
const testUserInput: CreateUserInput = {
  email: 'test@example.com',
  password: 'password123',
  full_name: 'Test User',
  phone: '+1234567890',
  role: 'client'
};

const testLoginInput: LoginInput = {
  email: 'test@example.com',
  password: 'password123'
};

describe('createUser', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a user', async () => {
    const result = await createUser(testUserInput);

    // Basic field validation
    expect(result.email).toEqual('test@example.com');
    expect(result.full_name).toEqual('Test User');
    expect(result.phone).toEqual('+1234567890');
    expect(result.role).toEqual('client');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.password).toEqual('hashed_password123');
  });

  it('should save user to database', async () => {
    const result = await createUser(testUserInput);

    // Query database to verify user was saved
    const users = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, result.id))
      .execute();

    expect(users).toHaveLength(1);
    expect(users[0].email).toEqual('test@example.com');
    expect(users[0].full_name).toEqual('Test User');
    expect(users[0].phone).toEqual('+1234567890');
    expect(users[0].role).toEqual('client');
    expect(users[0].password).toEqual('hashed_password123');
  });

  it('should hash password', async () => {
    const result = await createUser(testUserInput);

    expect(result.password).not.toEqual(testUserInput.password);
    expect(result.password).toEqual('hashed_password123');
  });

  it('should throw error for duplicate email', async () => {
    await createUser(testUserInput);

    // Try to create another user with same email
    expect(createUser(testUserInput)).rejects.toThrow();
  });

  it('should create user with nullable phone', async () => {
    const inputWithNullPhone: CreateUserInput = {
      ...testUserInput,
      phone: null
    };

    const result = await createUser(inputWithNullPhone);

    expect(result.phone).toBeNull();
  });
});

describe('loginUser', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should login user with valid credentials', async () => {
    // Create user first
    await createUser(testUserInput);

    const result = await loginUser(testLoginInput);

    expect(result.user.email).toEqual('test@example.com');
    expect(result.user.full_name).toEqual('Test User');
    expect(result.user.role).toEqual('client');
    expect(result.user.id).toBeDefined();
    expect(result.user.password).toBeUndefined(); // Password should not be returned
    expect(result.token).toEqual('jwt_token_for_user_1');
  });

  it('should throw error for invalid email', async () => {
    const invalidLoginInput: LoginInput = {
      email: 'nonexistent@example.com',
      password: 'password123'
    };

    expect(loginUser(invalidLoginInput)).rejects.toThrow(/invalid email or password/i);
  });

  it('should throw error for invalid password', async () => {
    // Create user first
    await createUser(testUserInput);

    const invalidPasswordInput: LoginInput = {
      email: 'test@example.com',
      password: 'wrongpassword'
    };

    expect(loginUser(invalidPasswordInput)).rejects.toThrow(/invalid email or password/i);
  });
});

describe('getCurrentUser', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return user for valid user ID', async () => {
    // Create user first
    const createdUser = await createUser(testUserInput);

    const result = await getCurrentUser(createdUser.id);

    expect(result).not.toBeNull();
    expect(result!.email).toEqual('test@example.com');
    expect(result!.full_name).toEqual('Test User');
    expect(result!.role).toEqual('client');
    expect(result!.id).toEqual(createdUser.id);
    expect(result!.password).toBeUndefined(); // Password should not be returned
  });

  it('should return null for invalid user ID', async () => {
    const result = await getCurrentUser(999);

    expect(result).toBeNull();
  });

  it('should return user with correct date types', async () => {
    // Create user first
    const createdUser = await createUser(testUserInput);

    const result = await getCurrentUser(createdUser.id);

    expect(result).not.toBeNull();
    expect(result!.created_at).toBeInstanceOf(Date);
    expect(result!.updated_at).toBeInstanceOf(Date);
  });
});
