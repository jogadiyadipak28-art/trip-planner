import { createId } from '@/lib/id';
import type { CurrencyCode, Trip, TripDay } from '@/types/trip';

export function createEmptyDay(index: number): TripDay {
  return {
    id: createId('day'),
    label: `Day ${index + 1}`,
    stops: [],
  };
}

export function createEmptyTrip(
  overrides: Partial<Omit<Trip, 'version'>> = {},
): Trip {
  const days = overrides.days ?? [createEmptyDay(0), createEmptyDay(1), createEmptyDay(2)];

  return {
    id: createId('trip'),
    name: 'Untitled trip',
    startDate: new Date().toISOString().slice(0, 10),
    baseCurrency: 'USD' satisfies CurrencyCode,
    savedPlaceIds: [],
    days,
    travelMode: 'walk',
    budget: {
      total: 1000,
      perCategory: {},
    },
    expenses: [],
    checklist: [],
    dayStartTime: '09:00',
    ...overrides,
    version: 1,
  };
}
