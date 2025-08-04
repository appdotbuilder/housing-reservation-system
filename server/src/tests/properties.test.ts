
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { propertiesTable, blocksTable, unitsTable } from '../db/schema';
import { type CreatePropertyInput, type PropertySearchInput } from '../schema';
import { 
  createProperty, 
  getProperties, 
  getPropertyById, 
  searchProperties, 
  updateProperty, 
  deleteProperty 
} from '../handlers/properties';
import { eq } from 'drizzle-orm';

const testPropertyInput: CreatePropertyInput = {
  name: 'Test Property',
  description: 'A test property for development',
  location: 'Jakarta',
  developer: 'Test Developer',
  image_url: 'https://example.com/image.jpg',
  facilities: 'Swimming pool, Gym, Security',
  is_active: true
};

describe('Property Handlers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  describe('createProperty', () => {
    it('should create a property successfully', async () => {
      const result = await createProperty(testPropertyInput);

      expect(result.id).toBeDefined();
      expect(result.name).toEqual('Test Property');
      expect(result.description).toEqual(testPropertyInput.description);
      expect(result.location).toEqual('Jakarta');
      expect(result.developer).toEqual('Test Developer');
      expect(result.image_url).toEqual(testPropertyInput.image_url);
      expect(result.facilities).toEqual(testPropertyInput.facilities);
      expect(result.is_active).toEqual(true);
      expect(result.created_at).toBeInstanceOf(Date);
      expect(result.updated_at).toBeInstanceOf(Date);
    });

    it('should save property to database', async () => {
      const result = await createProperty(testPropertyInput);

      const properties = await db.select()
        .from(propertiesTable)
        .where(eq(propertiesTable.id, result.id))
        .execute();

      expect(properties).toHaveLength(1);
      expect(properties[0].name).toEqual('Test Property');
      expect(properties[0].location).toEqual('Jakarta');
      expect(properties[0].is_active).toEqual(true);
    });

    it('should handle nullable fields correctly', async () => {
      const minimalInput: CreatePropertyInput = {
        name: 'Minimal Property',
        description: null,
        location: 'Bandung',
        developer: null,
        image_url: null,
        facilities: null,
        is_active: true
      };

      const result = await createProperty(minimalInput);

      expect(result.name).toEqual('Minimal Property');
      expect(result.description).toBeNull();
      expect(result.developer).toBeNull();
      expect(result.image_url).toBeNull();
      expect(result.facilities).toBeNull();
    });
  });

  describe('getProperties', () => {
    it('should return all active properties', async () => {
      await createProperty(testPropertyInput);
      await createProperty({
        ...testPropertyInput,
        name: 'Property 2',
        location: 'Surabaya'
      });

      const results = await getProperties();

      expect(results).toHaveLength(2);
      expect(results[0].is_active).toEqual(true);
      expect(results[1].is_active).toEqual(true);
    });

    it('should not return inactive properties', async () => {
      await createProperty(testPropertyInput);
      await createProperty({
        ...testPropertyInput,
        name: 'Inactive Property',
        is_active: false
      });

      const results = await getProperties();

      expect(results).toHaveLength(1);
      expect(results[0].name).toEqual('Test Property');
    });

    it('should return empty array when no properties exist', async () => {
      const results = await getProperties();
      expect(results).toHaveLength(0);
    });
  });

  describe('getPropertyById', () => {
    it('should return property when it exists', async () => {
      const created = await createProperty(testPropertyInput);
      const result = await getPropertyById(created.id);

      expect(result).not.toBeNull();
      expect(result!.id).toEqual(created.id);
      expect(result!.name).toEqual('Test Property');
    });

    it('should return null when property does not exist', async () => {
      const result = await getPropertyById(999);
      expect(result).toBeNull();
    });

    it('should return inactive properties', async () => {
      const created = await createProperty({
        ...testPropertyInput,
        is_active: false
      });
      
      const result = await getPropertyById(created.id);
      
      expect(result).not.toBeNull();
      expect(result!.is_active).toEqual(false);
    });
  });

  describe('searchProperties', () => {
    beforeEach(async () => {
      // Create test property with block and units
      const property = await createProperty(testPropertyInput);
      
      const block = await db.insert(blocksTable)
        .values({
          property_id: property.id,
          block_name: 'Block A',
          total_units: 2
        })
        .returning()
        .execute();

      await db.insert(unitsTable)
        .values([
          {
            block_id: block[0].id,
            unit_number: 'A1',
            unit_type: 'Studio',
            land_area: '50.00',
            building_area: '40.00',
            bedrooms: 1,
            bathrooms: 1,
            price: '500000000.00',
            status: 'available'
          },
          {
            block_id: block[0].id,
            unit_number: 'A2',
            unit_type: 'Two Bedroom',
            land_area: '80.00',
            building_area: '70.00',
            bedrooms: 2,
            bathrooms: 2,
            price: '800000000.00',
            status: 'available'
          }
        ])
        .execute();
    });

    it('should return all properties when no filters provided', async () => {
      const searchInput: PropertySearchInput = {};
      const results = await searchProperties(searchInput);

      expect(results).toHaveLength(1);
      expect(results[0].name).toEqual('Test Property');
    });

    it('should filter by location', async () => {
      const searchInput: PropertySearchInput = {
        location: 'Jakarta'
      };
      const results = await searchProperties(searchInput);

      expect(results).toHaveLength(1);
      expect(results[0].location).toEqual('Jakarta');
    });

    it('should filter by location case insensitive', async () => {
      const searchInput: PropertySearchInput = {
        location: 'jakarta'
      };
      const results = await searchProperties(searchInput);

      expect(results).toHaveLength(1);
    });

    it('should filter by minimum price', async () => {
      const searchInput: PropertySearchInput = {
        min_price: 600000000
      };
      const results = await searchProperties(searchInput);

      expect(results).toHaveLength(1);
    });

    it('should filter by maximum price', async () => {
      const searchInput: PropertySearchInput = {
        max_price: 600000000
      };
      const results = await searchProperties(searchInput);

      expect(results).toHaveLength(1);
    });

    it('should filter by price range', async () => {
      const searchInput: PropertySearchInput = {
        min_price: 400000000,
        max_price: 600000000
      };
      const results = await searchProperties(searchInput);

      expect(results).toHaveLength(1);
    });

    it('should filter by bedrooms', async () => {
      const searchInput: PropertySearchInput = {
        bedrooms: 2
      };
      const results = await searchProperties(searchInput);

      expect(results).toHaveLength(1);
    });

    it('should filter by bathrooms', async () => {
      const searchInput: PropertySearchInput = {
        bathrooms: 1
      };
      const results = await searchProperties(searchInput);

      expect(results).toHaveLength(1);
    });

    it('should filter by unit type', async () => {
      const searchInput: PropertySearchInput = {
        unit_type: 'Studio'
      };
      const results = await searchProperties(searchInput);

      expect(results).toHaveLength(1);
    });

    it('should filter by unit type case insensitive', async () => {
      const searchInput: PropertySearchInput = {
        unit_type: 'studio'
      };
      const results = await searchProperties(searchInput);

      expect(results).toHaveLength(1);
    });

    it('should return empty array when no matches found', async () => {
      const searchInput: PropertySearchInput = {
        location: 'Nonexistent City'
      };
      const results = await searchProperties(searchInput);

      expect(results).toHaveLength(0);
    });
  });

  describe('updateProperty', () => {
    it('should update property successfully', async () => {
      const created = await createProperty(testPropertyInput);
      
      const updateData = {
        name: 'Updated Property',
        location: 'Bandung'
      };

      const result = await updateProperty(created.id, updateData);

      expect(result.id).toEqual(created.id);
      expect(result.name).toEqual('Updated Property');
      expect(result.location).toEqual('Bandung');
      expect(result.developer).toEqual(testPropertyInput.developer);
      expect(result.updated_at).toBeInstanceOf(Date);
    });

    it('should save updated property to database', async () => {
      const created = await createProperty(testPropertyInput);
      
      await updateProperty(created.id, {
        name: 'Updated Property'
      });

      const properties = await db.select()
        .from(propertiesTable)
        .where(eq(propertiesTable.id, created.id))
        .execute();

      expect(properties[0].name).toEqual('Updated Property');
    });

    it('should throw error when property not found', async () => {
      await expect(updateProperty(999, { name: 'Updated' }))
        .rejects.toThrow(/property not found/i);
    });
  });

  describe('deleteProperty', () => {
    it('should soft delete property successfully', async () => {
      const created = await createProperty(testPropertyInput);
      
      const result = await deleteProperty(created.id);

      expect(result).toEqual(true);

      // Verify property is marked as inactive
      const properties = await db.select()
        .from(propertiesTable)
        .where(eq(propertiesTable.id, created.id))
        .execute();

      expect(properties[0].is_active).toEqual(false);
    });

    it('should return false when property not found', async () => {
      const result = await deleteProperty(999);
      expect(result).toEqual(false);
    });

    it('should not appear in getProperties after deletion', async () => {
      const created = await createProperty(testPropertyInput);
      
      await deleteProperty(created.id);
      
      const activeProperties = await getProperties();
      expect(activeProperties).toHaveLength(0);
    });
  });
});
