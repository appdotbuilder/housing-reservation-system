
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { unitsTable, blocksTable, propertiesTable } from '../db/schema';
import { type CreateUnitInput, type UpdateUnitStatusInput } from '../schema';
import { 
  createUnit, 
  getUnitsByBlockId, 
  getUnitById, 
  getAvailableUnits, 
  updateUnitStatus, 
  updateUnit, 
  deleteUnit 
} from '../handlers/units';
import { eq } from 'drizzle-orm';

describe('Units Handlers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let blockId: number;

  beforeEach(async () => {
    // Create prerequisite property and block
    const property = await db.insert(propertiesTable)
      .values({
        name: 'Test Property',
        location: 'Test Location'
      })
      .returning()
      .execute();

    const block = await db.insert(blocksTable)
      .values({
        property_id: property[0].id,
        block_name: 'Block A',
        total_units: 10
      })
      .returning()
      .execute();

    blockId = block[0].id;
  });

  describe('createUnit', () => {
    const testInput: CreateUnitInput = {
      block_id: 0, // Will be set in tests
      unit_number: 'A001',
      unit_type: '2BR',
      land_area: 72.5,
      building_area: 45.0,
      bedrooms: 2,
      bathrooms: 1,
      price: 450000000,
      status: 'available',
      floor_plan_image: 'floor-plan.jpg',
      description: 'Modern 2-bedroom unit'
    };

    it('should create a unit successfully', async () => {
      const input = { ...testInput, block_id: blockId };
      const result = await createUnit(input);

      expect(result.id).toBeDefined();
      expect(result.block_id).toEqual(blockId);
      expect(result.unit_number).toEqual('A001');
      expect(result.unit_type).toEqual('2BR');
      expect(result.land_area).toEqual(72.5);
      expect(typeof result.land_area).toBe('number');
      expect(result.building_area).toEqual(45.0);
      expect(typeof result.building_area).toBe('number');
      expect(result.bedrooms).toEqual(2);
      expect(result.bathrooms).toEqual(1);
      expect(result.price).toEqual(450000000);
      expect(typeof result.price).toBe('number');
      expect(result.status).toEqual('available');
      expect(result.floor_plan_image).toEqual('floor-plan.jpg');
      expect(result.description).toEqual('Modern 2-bedroom unit');
      expect(result.created_at).toBeInstanceOf(Date);
      expect(result.updated_at).toBeInstanceOf(Date);
    });

    it('should save unit to database with correct data types', async () => {
      const input = { ...testInput, block_id: blockId };
      const result = await createUnit(input);

      const units = await db.select()
        .from(unitsTable)
        .where(eq(unitsTable.id, result.id))
        .execute();

      expect(units).toHaveLength(1);
      const unit = units[0];
      expect(unit.block_id).toEqual(blockId);
      expect(unit.unit_number).toEqual('A001');
      expect(parseFloat(unit.land_area)).toEqual(72.5);
      expect(parseFloat(unit.building_area)).toEqual(45.0);
      expect(parseFloat(unit.price)).toEqual(450000000);
      expect(unit.status).toEqual('available');
    });

    it('should throw error for non-existent block', async () => {
      const input = { ...testInput, block_id: 99999 };
      
      await expect(createUnit(input)).rejects.toThrow(/Block with id 99999 not found/i);
    });
  });

  describe('getUnitsByBlockId', () => {
    beforeEach(async () => {
      // Create test units
      await db.insert(unitsTable)
        .values([
          {
            block_id: blockId,
            unit_number: 'A001',
            unit_type: '2BR',
            land_area: '72.5',
            building_area: '45.0',
            bedrooms: 2,
            bathrooms: 1,
            price: '450000000',
            status: 'available'
          },
          {
            block_id: blockId,
            unit_number: 'A002',
            unit_type: '3BR',
            land_area: '90.0',
            building_area: '60.0',
            bedrooms: 3,
            bathrooms: 2,
            price: '650000000',
            status: 'reserved'
          }
        ])
        .execute();
    });

    it('should return all units for a block', async () => {
      const result = await getUnitsByBlockId(blockId);

      expect(result).toHaveLength(2);
      expect(result[0].block_id).toEqual(blockId);
      expect(result[0].unit_number).toEqual('A001');
      expect(result[0].land_area).toEqual(72.5);
      expect(typeof result[0].land_area).toBe('number');
      expect(result[0].price).toEqual(450000000);
      expect(typeof result[0].price).toBe('number');
      
      expect(result[1].unit_number).toEqual('A002');
      expect(result[1].bedrooms).toEqual(3);
    });

    it('should return empty array for block with no units', async () => {
      // Create another block without units
      const anotherBlock = await db.insert(blocksTable)
        .values({
          property_id: 1,
          block_name: 'Block B',
          total_units: 5
        })
        .returning()
        .execute();

      const result = await getUnitsByBlockId(anotherBlock[0].id);
      expect(result).toHaveLength(0);
    });
  });

  describe('getUnitById', () => {
    let unitId: number;

    beforeEach(async () => {
      const unit = await db.insert(unitsTable)
        .values({
          block_id: blockId,
          unit_number: 'A001',
          unit_type: '2BR',
          land_area: '72.5',
          building_area: '45.0',
          bedrooms: 2,
          bathrooms: 1,
          price: '450000000',
          status: 'available'
        })
        .returning()
        .execute();
      
      unitId = unit[0].id;
    });

    it('should return unit by id', async () => {
      const result = await getUnitById(unitId);

      expect(result).not.toBeNull();
      expect(result!.id).toEqual(unitId);
      expect(result!.unit_number).toEqual('A001');
      expect(result!.land_area).toEqual(72.5);
      expect(typeof result!.land_area).toBe('number');
      expect(result!.price).toEqual(450000000);
      expect(typeof result!.price).toBe('number');
    });

    it('should return null for non-existent unit', async () => {
      const result = await getUnitById(99999);
      expect(result).toBeNull();
    });
  });

  describe('getAvailableUnits', () => {
    beforeEach(async () => {
      await db.insert(unitsTable)
        .values([
          {
            block_id: blockId,
            unit_number: 'A001',
            unit_type: '2BR',
            land_area: '72.5',
            building_area: '45.0',
            bedrooms: 2,
            bathrooms: 1,
            price: '450000000',
            status: 'available'
          },
          {
            block_id: blockId,
            unit_number: 'A002',
            unit_type: '3BR',
            land_area: '90.0',
            building_area: '60.0',
            bedrooms: 3,
            bathrooms: 2,
            price: '650000000',
            status: 'reserved'
          },
          {
            block_id: blockId,
            unit_number: 'A003',
            unit_type: '2BR',
            land_area: '72.5',
            building_area: '45.0',
            bedrooms: 2,
            bathrooms: 1,
            price: '450000000',
            status: 'available'
          }
        ])
        .execute();
    });

    it('should return only available units', async () => {
      const result = await getAvailableUnits();

      expect(result).toHaveLength(2);
      result.forEach(unit => {
        expect(unit.status).toEqual('available');
        expect(typeof unit.price).toBe('number');
        expect(typeof unit.land_area).toBe('number');
      });
    });

    it('should return empty array when no available units', async () => {
      // Update all units to non-available status
      await db.update(unitsTable)
        .set({ status: 'sold' })
        .execute();

      const result = await getAvailableUnits();
      expect(result).toHaveLength(0);
    });
  });

  describe('updateUnitStatus', () => {
    let unitId: number;

    beforeEach(async () => {
      const unit = await db.insert(unitsTable)
        .values({
          block_id: blockId,
          unit_number: 'A001',
          unit_type: '2BR',
          land_area: '72.5',
          building_area: '45.0',
          bedrooms: 2,
          bathrooms: 1,
          price: '450000000',
          status: 'available'
        })
        .returning()
        .execute();
      
      unitId = unit[0].id;
    });

    it('should update unit status successfully', async () => {
      const input: UpdateUnitStatusInput = {
        id: unitId,
        status: 'reserved'
      };

      const result = await updateUnitStatus(input);

      expect(result.id).toEqual(unitId);
      expect(result.status).toEqual('reserved');
      expect(result.updated_at).toBeInstanceOf(Date);
    });

    it('should save status update to database', async () => {
      const input: UpdateUnitStatusInput = {
        id: unitId,
        status: 'booked'
      };

      await updateUnitStatus(input);

      const units = await db.select()
        .from(unitsTable)
        .where(eq(unitsTable.id, unitId))
        .execute();

      expect(units[0].status).toEqual('booked');
    });

    it('should throw error for non-existent unit', async () => {
      const input: UpdateUnitStatusInput = {
        id: 99999,
        status: 'reserved'
      };

      await expect(updateUnitStatus(input)).rejects.toThrow(/Unit with id 99999 not found/i);
    });
  });

  describe('updateUnit', () => {
    let unitId: number;

    beforeEach(async () => {
      const unit = await db.insert(unitsTable)
        .values({
          block_id: blockId,
          unit_number: 'A001',
          unit_type: '2BR',
          land_area: '72.5',
          building_area: '45.0',
          bedrooms: 2,
          bathrooms: 1,
          price: '450000000',
          status: 'available'
        })
        .returning()
        .execute();
      
      unitId = unit[0].id;
    });

    it('should update unit fields successfully', async () => {
      const input = {
        unit_number: 'A001-UPDATED',
        price: 500000000,
        bedrooms: 3
      };

      const result = await updateUnit(unitId, input);

      expect(result.id).toEqual(unitId);
      expect(result.unit_number).toEqual('A001-UPDATED');
      expect(result.price).toEqual(500000000);
      expect(typeof result.price).toBe('number');
      expect(result.bedrooms).toEqual(3);
      expect(result.updated_at).toBeInstanceOf(Date);
    });

    it('should save updates to database', async () => {
      const input = {
        unit_type: '3BR-LUXURY',
        land_area: 100.0,
        building_area: 75.0
      };

      await updateUnit(unitId, input);

      const units = await db.select()
        .from(unitsTable)
        .where(eq(unitsTable.id, unitId))
        .execute();

      expect(units[0].unit_type).toEqual('3BR-LUXURY');
      expect(parseFloat(units[0].land_area)).toEqual(100.0);
      expect(parseFloat(units[0].building_area)).toEqual(75.0);
    });

    it('should throw error for non-existent unit', async () => {
      const input = { price: 500000000 };

      await expect(updateUnit(99999, input)).rejects.toThrow(/Unit with id 99999 not found/i);
    });

    it('should throw error for non-existent block when updating block_id', async () => {
      const input = { block_id: 99999 };

      await expect(updateUnit(unitId, input)).rejects.toThrow(/Block with id 99999 not found/i);
    });
  });

  describe('deleteUnit', () => {
    let unitId: number;

    beforeEach(async () => {
      const unit = await db.insert(unitsTable)
        .values({
          block_id: blockId,
          unit_number: 'A001',
          unit_type: '2BR',
          land_area: '72.5',
          building_area: '45.0',
          bedrooms: 2,
          bathrooms: 1,
          price: '450000000',
          status: 'available'
        })
        .returning()
        .execute();
      
      unitId = unit[0].id;
    });

    it('should delete unit successfully', async () => {
      const result = await deleteUnit(unitId);

      expect(result).toBe(true);

      // Verify unit is deleted
      const units = await db.select()
        .from(unitsTable)
        .where(eq(unitsTable.id, unitId))
        .execute();

      expect(units).toHaveLength(0);
    });

    it('should throw error for non-existent unit', async () => {
      await expect(deleteUnit(99999)).rejects.toThrow(/Unit with id 99999 not found/i);
    });
  });
});
