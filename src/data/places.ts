import rawPlaces from '@/data/places.json';
import type { Place } from '@/types/trip';

export const PLACES: Place[] = rawPlaces as Place[];

export const PLACES_BY_ID: ReadonlyMap<string, Place> = new Map(
  PLACES.map((place) => [place.id, place]),
);

export function getPlace(id: string): Place | undefined {
  return PLACES_BY_ID.get(id);
}

export function getPlacesByIds(ids: string[]): Place[] {
  return ids
    .map((id) => PLACES_BY_ID.get(id))
    .filter((place): place is Place => place !== undefined);
}
