import { describe, expect, it } from 'vitest';
import { createEmptyTrip } from '@/lib/createTrip';
import { PlaceSchema, TripSchema } from '@/lib/schema';
import { PLACES } from '@/data/places';

describe('Zod schemas', () => {
  it('accepts a valid empty trip', () => {
    const result = TripSchema.safeParse(createEmptyTrip());
    expect(result.success).toBe(true);
  });

  it('rejects a trip missing version', () => {
    const trip = createEmptyTrip();
    const { version: _version, ...rest } = trip;
    const result = TripSchema.safeParse(rest);
    expect(result.success).toBe(false);
  });

  it('accepts all mock places', () => {
    for (const place of PLACES) {
      const result = PlaceSchema.safeParse(place);
      expect(result.success, place.id).toBe(true);
    }
  });

  it('rejects an invalid category on a place', () => {
    const bad = { ...PLACES[0], category: 'museum' };
    expect(PlaceSchema.safeParse(bad).success).toBe(false);
  });
});
