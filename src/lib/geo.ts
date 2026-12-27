import type { TravelMode } from '@/types/trip';

const EARTH_RADIUS_KM = 6371;
const DETOUR_FACTOR = 1.3;

/** Speeds in km/h used for estimated travel times. */
export const TRAVEL_SPEEDS_KMH: Record<TravelMode, number> = {
  walk: 4.5,
  transit: 20,
  drive: 30,
};

export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}

export interface TravelEstimate {
  mode: TravelMode;
  distanceKm: number;
  durationMin: number;
  estimated: true;
}

export function estimateTravel(
  from: { lat: number; lng: number },
  to: { lat: number; lng: number },
  mode: TravelMode,
): TravelEstimate {
  const straight = haversineKm(from.lat, from.lng, to.lat, to.lng);
  const distanceKm = straight * DETOUR_FACTOR;
  const hours = distanceKm / TRAVEL_SPEEDS_KMH[mode];
  const durationMin = Math.max(1, Math.round(hours * 60));
  return { mode, distanceKm, durationMin, estimated: true };
}

export function formatDistanceKm(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(km < 10 ? 1 : 0)} km`;
}

export function formatDurationMin(min: number): string {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}
