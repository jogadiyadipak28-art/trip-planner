import { describe, expect, it } from 'vitest';
import { createSampleTrip } from '@/store/tripStore';
import { tripToJson, parseTripJson } from '@/lib/exportImport';
import {
  buildSharePayload,
  encodeSharePayload,
  decodeSharePayload,
} from '@/lib/share';

describe('JSON export/import round-trip', () => {
  it('exports valid JSON and re-imports the same trip', () => {
    const original = createSampleTrip();
    const json = tripToJson(original);
    expect(() => JSON.parse(json)).not.toThrow();

    const result = parseTripJson(json);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    // Deep equality on key fields
    expect(result.trip.id).toBe(original.id);
    expect(result.trip.name).toBe(original.name);
    expect(result.trip.days.length).toBe(original.days.length);
    expect(result.trip.expenses.length).toBe(original.expenses.length);
    expect(result.trip.checklist.length).toBe(original.checklist.length);
    expect(result.trip.budget.total).toBe(original.budget.total);
  });

  it('round-trips preserve all stop placeIds', () => {
    const original = createSampleTrip();
    const json = tripToJson(original);
    const result = parseTripJson(json);
    if (!result.ok) throw new Error(result.error);

    for (let i = 0; i < original.days.length; i++) {
      const origStops = original.days[i]!.stops.map((s) => s.placeId);
      const importedStops = result.trip.days[i]!.stops.map((s) => s.placeId);
      expect(importedStops).toEqual(origStops);
    }
  });

  it('rejects JSON with invalid category', () => {
    const trip = createSampleTrip();
    const json = JSON.stringify({ ...trip, days: [{ ...trip.days[0], stops: [{ placeId: 'x', travelModeOverride: 'rocket' }] }] });
    const result = parseTripJson(json);
    expect(result.ok).toBe(false);
  });
});

describe('Share encode/decode round-trip', () => {
  it('encodes and decodes a sample trip successfully', () => {
    const trip = createSampleTrip();
    const payload = buildSharePayload(trip, []);
    const encoded = encodeSharePayload(payload);
    expect(typeof encoded).toBe('string');
    expect(encoded.length).toBeGreaterThan(10);

    const decoded = decodeSharePayload(encoded);
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;

    expect(decoded.payload.trip.id).toBe(trip.id);
    expect(decoded.payload.trip.name).toBe(trip.name);
  });

  it('includes only referenced places in the payload', () => {
    const trip = createSampleTrip();
    const payload = buildSharePayload(trip, []);
    // All places in payload must be referenced by savedPlaceIds or stops
    const refIds = new Set([
      ...trip.savedPlaceIds,
      ...trip.days.flatMap((d) => d.stops.map((s) => s.placeId)),
    ]);
    for (const place of payload.places) {
      expect(refIds.has(place.id)).toBe(true);
    }
  });

  it('returns an error for a corrupted payload', () => {
    const result = decodeSharePayload('not_valid_base64!!!');
    expect(result.ok).toBe(false);
  });

  it('returns an error for well-formed but invalid schema', async () => {
    // Encode a plain object that doesn't match SharePayloadSchema
    const { compressToEncodedURIComponent } = await import('lz-string');
    const encoded = compressToEncodedURIComponent(
      JSON.stringify({ trip: null, places: [] }),
    );
    const result = decodeSharePayload(encoded);
    expect(result.ok).toBe(false);
  });
});
