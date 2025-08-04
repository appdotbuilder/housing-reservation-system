
import { db } from '../db';
import { blocksTable, propertiesTable } from '../db/schema';
import { type CreateBlockInput, type Block } from '../schema';
import { eq } from 'drizzle-orm';

export async function createBlock(input: CreateBlockInput): Promise<Block> {
  try {
    // Verify that the property exists
    const property = await db.select()
      .from(propertiesTable)
      .where(eq(propertiesTable.id, input.property_id))
      .execute();

    if (property.length === 0) {
      throw new Error('Property not found');
    }

    // Insert block record
    const result = await db.insert(blocksTable)
      .values({
        property_id: input.property_id,
        block_name: input.block_name,
        total_units: input.total_units
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Block creation failed:', error);
    throw error;
  }
}

export async function getBlocksByPropertyId(propertyId: number): Promise<Block[]> {
  try {
    const blocks = await db.select()
      .from(blocksTable)
      .where(eq(blocksTable.property_id, propertyId))
      .execute();

    return blocks;
  } catch (error) {
    console.error('Failed to fetch blocks by property:', error);
    throw error;
  }
}

export async function getBlockById(id: number): Promise<Block | null> {
  try {
    const blocks = await db.select()
      .from(blocksTable)
      .where(eq(blocksTable.id, id))
      .execute();

    return blocks.length > 0 ? blocks[0] : null;
  } catch (error) {
    console.error('Failed to fetch block by id:', error);
    throw error;
  }
}

export async function updateBlock(id: number, input: Partial<CreateBlockInput>): Promise<Block> {
  try {
    // Check if block exists
    const existingBlock = await getBlockById(id);
    if (!existingBlock) {
      throw new Error('Block not found');
    }

    // If property_id is being updated, verify new property exists
    if (input.property_id && input.property_id !== existingBlock.property_id) {
      const property = await db.select()
        .from(propertiesTable)
        .where(eq(propertiesTable.id, input.property_id))
        .execute();

      if (property.length === 0) {
        throw new Error('Property not found');
      }
    }

    // Update block record
    const result = await db.update(blocksTable)
      .set({
        ...input,
        updated_at: new Date()
      })
      .where(eq(blocksTable.id, id))
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Block update failed:', error);
    throw error;
  }
}

export async function deleteBlock(id: number): Promise<boolean> {
  try {
    // Check if block exists
    const existingBlock = await getBlockById(id);
    if (!existingBlock) {
      throw new Error('Block not found');
    }

    // Delete block record
    await db.delete(blocksTable)
      .where(eq(blocksTable.id, id))
      .execute();

    return true;
  } catch (error) {
    console.error('Block deletion failed:', error);
    throw error;
  }
}
