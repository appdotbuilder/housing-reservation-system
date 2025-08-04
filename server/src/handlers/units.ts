
import { db } from '../db';
import { unitsTable, blocksTable } from '../db/schema';
import { type CreateUnitInput, type Unit, type UpdateUnitStatusInput } from '../schema';
import { eq } from 'drizzle-orm';

export async function createUnit(input: CreateUnitInput): Promise<Unit> {
  try {
    // Verify block exists first to prevent foreign key constraint violation
    const block = await db.select()
      .from(blocksTable)
      .where(eq(blocksTable.id, input.block_id))
      .execute();

    if (block.length === 0) {
      throw new Error(`Block with id ${input.block_id} not found`);
    }

    // Insert unit record with numeric conversions
    const result = await db.insert(unitsTable)
      .values({
        block_id: input.block_id,
        unit_number: input.unit_number,
        unit_type: input.unit_type,
        land_area: input.land_area.toString(),
        building_area: input.building_area.toString(),
        bedrooms: input.bedrooms,
        bathrooms: input.bathrooms,
        price: input.price.toString(),
        status: input.status,
        floor_plan_image: input.floor_plan_image,
        description: input.description
      })
      .returning()
      .execute();

    const unit = result[0];
    return {
      ...unit,
      land_area: parseFloat(unit.land_area),
      building_area: parseFloat(unit.building_area),
      price: parseFloat(unit.price)
    };
  } catch (error) {
    console.error('Unit creation failed:', error);
    throw error;
  }
}

export async function getUnitsByBlockId(blockId: number): Promise<Unit[]> {
  try {
    const results = await db.select()
      .from(unitsTable)
      .where(eq(unitsTable.block_id, blockId))
      .execute();

    return results.map(unit => ({
      ...unit,
      land_area: parseFloat(unit.land_area),
      building_area: parseFloat(unit.building_area),
      price: parseFloat(unit.price)
    }));
  } catch (error) {
    console.error('Fetch units by block failed:', error);
    throw error;
  }
}

export async function getUnitById(id: number): Promise<Unit | null> {
  try {
    const results = await db.select()
      .from(unitsTable)
      .where(eq(unitsTable.id, id))
      .execute();

    if (results.length === 0) {
      return null;
    }

    const unit = results[0];
    return {
      ...unit,
      land_area: parseFloat(unit.land_area),
      building_area: parseFloat(unit.building_area),
      price: parseFloat(unit.price)
    };
  } catch (error) {
    console.error('Fetch unit by id failed:', error);
    throw error;
  }
}

export async function getAvailableUnits(): Promise<Unit[]> {
  try {
    const results = await db.select()
      .from(unitsTable)
      .where(eq(unitsTable.status, 'available'))
      .execute();

    return results.map(unit => ({
      ...unit,
      land_area: parseFloat(unit.land_area),
      building_area: parseFloat(unit.building_area),
      price: parseFloat(unit.price)
    }));
  } catch (error) {
    console.error('Fetch available units failed:', error);
    throw error;
  }
}

export async function updateUnitStatus(input: UpdateUnitStatusInput): Promise<Unit> {
  try {
    // Verify unit exists first
    const existingUnit = await db.select()
      .from(unitsTable)
      .where(eq(unitsTable.id, input.id))
      .execute();

    if (existingUnit.length === 0) {
      throw new Error(`Unit with id ${input.id} not found`);
    }

    const result = await db.update(unitsTable)
      .set({
        status: input.status,
        updated_at: new Date()
      })
      .where(eq(unitsTable.id, input.id))
      .returning()
      .execute();

    const unit = result[0];
    return {
      ...unit,
      land_area: parseFloat(unit.land_area),
      building_area: parseFloat(unit.building_area),
      price: parseFloat(unit.price)
    };
  } catch (error) {
    console.error('Unit status update failed:', error);
    throw error;
  }
}

export async function updateUnit(id: number, input: Partial<CreateUnitInput>): Promise<Unit> {
  try {
    // Verify unit exists first
    const existingUnit = await db.select()
      .from(unitsTable)
      .where(eq(unitsTable.id, id))
      .execute();

    if (existingUnit.length === 0) {
      throw new Error(`Unit with id ${id} not found`);
    }

    // If block_id is being updated, verify the new block exists
    if (input.block_id !== undefined) {
      const block = await db.select()
        .from(blocksTable)
        .where(eq(blocksTable.id, input.block_id))
        .execute();

      if (block.length === 0) {
        throw new Error(`Block with id ${input.block_id} not found`);
      }
    }

    // Build update object with numeric conversions
    const updateData: any = {
      updated_at: new Date()
    };

    if (input.block_id !== undefined) updateData.block_id = input.block_id;
    if (input.unit_number !== undefined) updateData.unit_number = input.unit_number;
    if (input.unit_type !== undefined) updateData.unit_type = input.unit_type;
    if (input.land_area !== undefined) updateData.land_area = input.land_area.toString();
    if (input.building_area !== undefined) updateData.building_area = input.building_area.toString();
    if (input.bedrooms !== undefined) updateData.bedrooms = input.bedrooms;
    if (input.bathrooms !== undefined) updateData.bathrooms = input.bathrooms;
    if (input.price !== undefined) updateData.price = input.price.toString();
    if (input.status !== undefined) updateData.status = input.status;
    if (input.floor_plan_image !== undefined) updateData.floor_plan_image = input.floor_plan_image;
    if (input.description !== undefined) updateData.description = input.description;

    const result = await db.update(unitsTable)
      .set(updateData)
      .where(eq(unitsTable.id, id))
      .returning()
      .execute();

    const unit = result[0];
    return {
      ...unit,
      land_area: parseFloat(unit.land_area),
      building_area: parseFloat(unit.building_area),
      price: parseFloat(unit.price)
    };
  } catch (error) {
    console.error('Unit update failed:', error);
    throw error;
  }
}

export async function deleteUnit(id: number): Promise<boolean> {
  try {
    // Verify unit exists first
    const existingUnit = await db.select()
      .from(unitsTable)
      .where(eq(unitsTable.id, id))
      .execute();

    if (existingUnit.length === 0) {
      throw new Error(`Unit with id ${id} not found`);
    }

    await db.delete(unitsTable)
      .where(eq(unitsTable.id, id))
      .execute();

    return true;
  } catch (error) {
    console.error('Unit deletion failed:', error);
    throw error;
  }
}
