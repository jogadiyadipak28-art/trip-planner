import { describe, expect, it } from 'vitest';
import { estimateTravel, haversineKm } from '@/lib/geo';

describe('haversineKm', () => {
  it('returns 0 for the same point', () => {
    expect(haversineKm(38.72, -9.14, 38.72, -9.14)).toBe(0);
  });

  it('estimates Lisbon to Porto around 270–320 km', () => {
    const km = haversineKm(38.7223, -9.1393, 41.1496, -8.6109);
    expect(km).toBeGreaterThan(270);
    expect(km).toBeLessThan(320);
  });
});

describe('estimateTravel', () => {
  it('applies the 1.3 detour factor and walk speed', () => {
    const from = { lat: 38.7075, lng: -9.1365 };
    const to = { lat: 38.7139, lng: -9.1334 };
    const straight = haversineKm(from.lat, from.lng, to.lat, to.lng);
    const estimate = estimateTravel(from, to, 'walk');
    expect(estimate.estimated).toBe(true);
    expect(estimate.distanceKm).toBeCloseTo(straight * 1.3, 6);
    expect(estimate.durationMin).toBe(
      Math.max(1, Math.round((estimate.distanceKm / 4.5) * 60)),
    );
  });

  it('is faster for drive than walk', () => {
    const from = { lat: 38.7, lng: -9.2 };
    const to = { lat: 38.75, lng: -9.1 };
    const walk = estimateTravel(from, to, 'walk');
    const drive = estimateTravel(from, to, 'drive');
    expect(drive.durationMin).toBeLessThan(walk.durationMin);
  });
});
