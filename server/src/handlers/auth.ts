
import { db } from '../db';
import { usersTable } from '../db/schema';
import { type CreateUserInput, type LoginInput, type User } from '../schema';
import { eq } from 'drizzle-orm';

export async function createUser(input: CreateUserInput): Promise<User> {
  try {
    // Hash password (in real implementation, use bcrypt or similar)
    const hashedPassword = await hashPassword(input.password);

    // Insert user record
    const result = await db.insert(usersTable)
      .values({
        email: input.email,
        password: hashedPassword,
        full_name: input.full_name,
        phone: input.phone,
        role: input.role
      })
      .returning()
      .execute();

    const user = result[0];
    return user;
  } catch (error) {
    console.error('User creation failed:', error);
    throw error;
  }
}

export async function loginUser(input: LoginInput): Promise<{ user: User; token: string }> {
  try {
    // Find user by email
    const users = await db.select()
      .from(usersTable)
      .where(eq(usersTable.email, input.email))
      .execute();

    if (users.length === 0) {
      throw new Error('Invalid email or password');
    }

    const user = users[0];

    // Verify password
    const isPasswordValid = await verifyPassword(input.password, user.password);
    if (!isPasswordValid) {
      throw new Error('Invalid email or password');
    }

    // Generate JWT token
    const token = generateJWT(user.id);

    // Return user without password
    const { password, ...userWithoutPassword } = user;
    return {
      user: userWithoutPassword as User,
      token
    };
  } catch (error) {
    console.error('Login failed:', error);
    throw error;
  }
}

export async function getCurrentUser(userId: number): Promise<User | null> {
  try {
    const users = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, userId))
      .execute();

    if (users.length === 0) {
      return null;
    }

    // Return user without password
    const { password, ...userWithoutPassword } = users[0];
    return userWithoutPassword as User;
  } catch (error) {
    console.error('Get current user failed:', error);
    throw error;
  }
}

// Helper functions (simplified for demo - use proper libraries in production)
async function hashPassword(password: string): Promise<string> {
  // In production, use bcrypt or similar
  return `hashed_${password}`;
}

async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
  // In production, use bcrypt.compare or similar
  return hashedPassword === `hashed_${password}`;
}

function generateJWT(userId: number): string {
  // In production, use proper JWT library like jsonwebtoken
  return `jwt_token_for_user_${userId}`;
}
