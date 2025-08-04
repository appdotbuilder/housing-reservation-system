
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { propertiesTable, blocksTable } from '../db/schema';
import { type CreateBlockInput, type CreatePropertyInput } from '../schema';
import { 
  createBlock, 
  getBlocksByPropertyId, 
  getBlockById, 
  updateBlock, 
  deleteBlock 
} from '../handlers/blocks';
import { eq } from 'drizzle-orm';

// Test data
const testPropertyInput: CreatePropertyInput = {
  name: 'Test Property',
  description: 'A property for testing',
  location: 'Test Location',
  developer: 'Test Developer',
  image_url: null,
  facilities: 'Pool, Gym',
  is_active: true
};

const testBlockInput: CreateBlockInput = {
  property_id: 1, // Will be updated with actual property id
  block_name: 'Block A',
  total_units: 50
};

describe('Block Handlers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let propertyId: number;

  beforeEach(async () => {
    // Create test property first
    const propertyResult = await db.insert(propertiesTable)
      .values(testPropertyInput)
      .returning()
      .execute();
    propertyId = propertyResult[0].id;
  });

  describe('createBlock', () => {
    it('should create a block', async () => {
      const input = { ...testBlockInput, property_id: propertyId };
      const result = await createBlock(input);

      expect(result.property_id).toEqual(propertyId);
      expect(result.block_name).toEqual('Block A');
      expect(result.total_units).toEqual(50);
      expect(result.id).toBeDefined();
      expect(result.created_at).toBeInstanceOf(Date);
      expect(result.updated_at).toBeInstanceOf(Date);
    });

    it('should save block to database', async () => {
      const input = { ...testBlockInput, property_id: propertyId };
      const result = await createBlock(input);

      const blocks = await db.select()
        .from(blocksTable)
        .where(eq(blocksTable.id, result.id))
        .execute();

      expect(blocks).toHaveLength(1);
      expect(blocks[0].block_name).toEqual('Block A');
      expect(blocks[0].property_id).toEqual(propertyId);
      expect(blocks[0].total_units).toEqual(50);
    });

    it('should throw error when property does not exist', async () => {
      const input = { ...testBlockInput, property_id: 9999 };

      expect(createBlock(input)).rejects.toThrow(/property not found/i);
    });
  });

  describe('getBlocksByPropertyId', () => {
    it('should return blocks for a property', async () => {
      // Create multiple blocks
      const input1 = { ...testBlockInput, property_id: propertyId, block_name: 'Block A' };
      const input2 = { ...testBlockInput, property_id: propertyId, block_name: 'Block B', total_units: 75 };
      
      await createBlock(input1);
      await createBlock(input2);

      const blocks = await getBlocksByPropertyId(propertyId);

      expect(blocks).toHaveLength(2);
      expect(blocks.map(b => b.block_name)).toContain('Block A');
      expect(blocks.map(b => b.block_name)).toContain('Block B');
      expect(blocks.every(b => b.property_id === propertyId)).toBe(true);
    });

    it('should return empty array when no blocks exist', async () => {
      const blocks = await getBlocksByPropertyId(propertyId);
      expect(blocks).toHaveLength(0);
    });
  });

  describe('getBlockById', () => {
    it('should return block when it exists', async () => {
      const input = { ...testBlockInput, property_id: propertyId };
      const created = await createBlock(input);

      const result = await getBlockById(created.id);

      expect(result).not.toBeNull();
      expect(result!.id).toEqual(created.id);
      expect(result!.block_name).toEqual('Block A');
      expect(result!.property_id).toEqual(propertyId);
    });

    it('should return null when block does not exist', async () => {
      const result = await getBlockById(9999);
      expect(result).toBeNull();
    });
  });

  describe('updateBlock', () => {
    it('should update block information', async () => {
      const input = { ...testBlockInput, property_id: propertyId };
      const created = await createBlock(input);

      const updateInput = {
        block_name: 'Updated Block A',
        total_units: 100
      };

      const result = await updateBlock(created.id, updateInput);

      expect(result.id).toEqual(created.id);
      expect(result.block_name).toEqual('Updated Block A');
      expect(result.total_units).toEqual(100);
      expect(result.property_id).toEqual(propertyId);
      expect(result.updated_at).toBeInstanceOf(Date);
    });

    it('should update block in database', async () => {
      const input = { ...testBlockInput, property_id: propertyId };
      const created = await createBlock(input);

      await updateBlock(created.id, { block_name: 'Updated Block' });

      const blocks = await db.select()
        .from(blocksTable)
        .where(eq(blocksTable.id, created.id))
        .execute();

      expect(blocks[0].block_name).toEqual('Updated Block');
    });

    it('should throw error when block does not exist', async () => {
      const updateInput = { block_name: 'New Name' };

      expect(updateBlock(9999, updateInput)).rejects.toThrow(/block not found/i);
    });

    it('should throw error when updating to non-existent property', async () => {
      const input = { ...testBlockInput, property_id: propertyId };
      const created = await createBlock(input);

      const updateInput = { property_id: 9999 };

      expect(updateBlock(created.id, updateInput)).rejects.toThrow(/property not found/i);
    });
  });

  describe('deleteBlock', () => {
    it('should delete existing block', async () => {
      const input = { ...testBlockInput, property_id: propertyId };
      const created = await createBlock(input);

      const result = await deleteBlock(created.id);

      expect(result).toBe(true);

      // Verify block is deleted from database
      const blocks = await db.select()
        .from(blocksTable)
        .where(eq(blocksTable.id, created.id))
        .execute();

      expect(blocks).toHaveLength(0);
    });

    it('should throw error when block does not exist', async () => {
      expect(deleteBlock(9999)).rejects.toThrow(/block not found/i);
    });
  });
});
