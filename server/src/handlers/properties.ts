
import { db } from '../db';
import { propertiesTable, unitsTable, blocksTable } from '../db/schema';
import { type CreatePropertyInput, type Property, type PropertySearchInput } from '../schema';
import { eq, and, gte, lte, sql, SQL } from 'drizzle-orm';

export async function createProperty(input: CreatePropertyInput): Promise<Property> {
  try {
    const result = await db.insert(propertiesTable)
      .values({
        name: input.name,
        description: input.description,
        location: input.location,
        developer: input.developer,
        image_url: input.image_url,
        facilities: input.facilities,
        is_active: input.is_active
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Property creation failed:', error);
    throw error;
  }
}

export async function getProperties(): Promise<Property[]> {
  try {
    const results = await db.select()
      .from(propertiesTable)
      .where(eq(propertiesTable.is_active, true))
      .execute();

    return results;
  } catch (error) {
    console.error('Getting properties failed:', error);
    throw error;
  }
}

export async function getPropertyById(id: number): Promise<Property | null> {
  try {
    const results = await db.select()
      .from(propertiesTable)
      .where(eq(propertiesTable.id, id))
      .execute();

    return results.length > 0 ? results[0] : null;
  } catch (error) {
    console.error('Getting property by ID failed:', error);
    throw error;
  }
}

export async function searchProperties(input: PropertySearchInput): Promise<Property[]> {
  try {
    // Build the base query with joins
    const baseQuery = db.select()
      .from(propertiesTable)
      .innerJoin(blocksTable, eq(propertiesTable.id, blocksTable.property_id))
      .innerJoin(unitsTable, eq(blocksTable.id, unitsTable.block_id));

    const conditions: SQL<unknown>[] = [];

    // Always filter for active properties
    conditions.push(eq(propertiesTable.is_active, true));

    // Location filter
    if (input.location) {
      conditions.push(sql`${propertiesTable.location} ILIKE ${`%${input.location}%`}`);
    }

    // Price range filters
    if (input.min_price !== undefined) {
      conditions.push(gte(unitsTable.price, input.min_price.toString()));
    }

    if (input.max_price !== undefined) {
      conditions.push(lte(unitsTable.price, input.max_price.toString()));
    }

    // Bedroom filter
    if (input.bedrooms !== undefined) {
      conditions.push(eq(unitsTable.bedrooms, input.bedrooms));
    }

    // Bathroom filter
    if (input.bathrooms !== undefined) {
      conditions.push(eq(unitsTable.bathrooms, input.bathrooms));
    }

    // Unit type filter
    if (input.unit_type) {
      conditions.push(sql`${unitsTable.unit_type} ILIKE ${`%${input.unit_type}%`}`);
    }

    // Apply all conditions to the query
    const results = await baseQuery
      .where(and(...conditions))
      .execute();

    // Extract unique properties from joined results
    const propertyMap = new Map<number, Property>();
    
    results.forEach(result => {
      const property = (result as any).properties;
      if (!propertyMap.has(property.id)) {
        propertyMap.set(property.id, property);
      }
    });

    return Array.from(propertyMap.values());
  } catch (error) {
    console.error('Property search failed:', error);
    throw error;
  }
}

export async function updateProperty(id: number, input: Partial<CreatePropertyInput>): Promise<Property> {
  try {
    const result = await db.update(propertiesTable)
      .set({
        ...input,
        updated_at: new Date()
      })
      .where(eq(propertiesTable.id, id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error('Property not found');
    }

    return result[0];
  } catch (error) {
    console.error('Property update failed:', error);
    throw error;
  }
}

export async function deleteProperty(id: number): Promise<boolean> {
  try {
    const result = await db.update(propertiesTable)
      .set({
        is_active: false,
        updated_at: new Date()
      })
      .where(eq(propertiesTable.id, id))
      .returning()
      .execute();

    return result.length > 0;
  } catch (error) {
    console.error('Property deletion failed:', error);
    throw error;
  }
}
