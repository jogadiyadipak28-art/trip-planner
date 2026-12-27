export type Category =
  | 'sight'
  | 'food'
  | 'stay'
  | 'transport'
  | 'activity'
  | 'shopping';

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'INR' | 'JPY' | 'AUD';

export type TravelMode = 'walk' | 'transit' | 'drive';

export interface Place {
  id: string;
  name: string;
  category: Category;
  lat: number;
  lng: number;
  description: string;
  costEstimate: number;
  currency: CurrencyCode;
  durationMin: number;
}

export interface DayStop {
  placeId: string;
  /** Optional per-leg travel mode override from the previous stop. */
  travelModeOverride?: TravelMode;
}

export interface TripDay {
  id: string;
  label: string;
  stops: DayStop[];
}

export interface Budget {
  total: number;
  perCategory: Partial<Record<Category, number>>;
}

export interface Expense {
  id: string;
  category: Category;
  amount: number;
  currency: CurrencyCode;
  note: string;
  dayId?: string;
}

export interface ChecklistNode {
  id: string;
  text: string;
  done: boolean;
  children: ChecklistNode[];
}

export interface Trip {
  version: 1;
  id: string;
  name: string;
  startDate: string;
  baseCurrency: CurrencyCode;
  savedPlaceIds: string[];
  days: TripDay[];
  travelMode: TravelMode;
  budget: Budget;
  expenses: Expense[];
  checklist: ChecklistNode[];
  /** Local start time for ICS export, HH:mm (default 09:00). */
  dayStartTime?: string;
}

export const CATEGORIES: readonly Category[] = [
  'sight',
  'food',
  'stay',
  'transport',
  'activity',
  'shopping',
] as const;

export const CURRENCIES: readonly CurrencyCode[] = [
  'USD',
  'EUR',
  'GBP',
  'INR',
  'JPY',
  'AUD',
] as const;

export const TRAVEL_MODES: readonly TravelMode[] = [
  'walk',
  'transit',
  'drive',
] as const;

export const CATEGORY_LABELS: Record<Category, string> = {
  sight: 'Sight',
  food: 'Food',
  stay: 'Stay',
  transport: 'Transport',
  activity: 'Activity',
  shopping: 'Shopping',
};

export const CATEGORY_COLORS: Record<Category, string> = {
  sight: '#2563eb',
  food: '#ea580c',
  stay: '#7c3aed',
  transport: '#64748b',
  activity: '#16a34a',
  shopping: '#db2777',
};
