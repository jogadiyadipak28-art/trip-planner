import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';
import { SharePayloadSchema, type SharePayload } from '@/lib/schema';
import { resolvePlace } from '@/store/selectors';
import type { Place, Trip } from '@/types/trip';

/** Soft warning threshold for share URL size (characters). */
export const SHARE_SIZE_WARN = 6000;

export function buildSharePayload(
  trip: Trip,
  customPlaces: Place[] = [],
): SharePayload {
  const placeIds = new Set<string>([
    ...trip.savedPlaceIds,
    ...trip.days.flatMap((day) => day.stops.map((stop) => stop.placeId)),
  ]);

  const places: Place[] = [];
  for (const id of placeIds) {
    const place = resolvePlace(id, customPlaces);
    if (place) places.push(place);
  }

  return { trip, places };
}

export function encodeSharePayload(payload: SharePayload): string {
  const json = JSON.stringify(payload);
  return compressToEncodedURIComponent(json);
}

export function decodeSharePayload(encoded: string):
  | { ok: true; payload: SharePayload }
  | { ok: false; error: string } {
  try {
    const json = decompressFromEncodedURIComponent(encoded);
    if (!json) {
      return { ok: false, error: 'Could not decompress share link.' };
    }
    const parsed: unknown = JSON.parse(json);
    const result = SharePayloadSchema.safeParse(parsed);
    if (!result.success) {
      return {
        ok: false,
        error: result.error.issues.map((i) => i.message).join('; ') || 'Invalid share data.',
      };
    }
    return { ok: true, payload: result.data };
  } catch {
    return { ok: false, error: 'Share link is corrupted or invalid.' };
  }
}

export function buildShareUrl(encoded: string, origin = window.location.origin): string {
  const base = `${origin}${window.location.pathname}`;
  return `${base}#/share/${encoded}`;
}

export function shareUrlLength(encoded: string): number {
  return buildShareUrl(encoded).length;
}
