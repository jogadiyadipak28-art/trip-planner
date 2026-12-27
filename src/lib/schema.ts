import { z } from 'zod';
import type { ChecklistNode } from '@/types/trip';

export const CategorySchema = z.enum([
  'sight',
  'food',
  'stay',
  'transport',
  'activity',
  'shopping',
]);

export const CurrencyCodeSchema = z.enum([
  'USD',
  'EUR',
  'GBP',
  'INR',
  'JPY',
  'AUD',
]);

export const TravelModeSchema = z.enum(['walk', 'transit', 'drive']);

export const PlaceSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  category: CategorySchema,
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  description: z.string(),
  costEstimate: z.number().nonnegative(),
  currency: CurrencyCodeSchema,
  durationMin: z.number().nonnegative(),
});

export const DayStopSchema = z.object({
  placeId: z.string().min(1),
  travelModeOverride: TravelModeSchema.optional(),
});

export const TripDaySchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  stops: z.array(DayStopSchema),
});

export const BudgetSchema = z.object({
  total: z.number().nonnegative(),
  perCategory: z.partialRecord(CategorySchema, z.number().nonnegative()).default({}),
});

export const ExpenseSchema = z.object({
  id: z.string().min(1),
  category: CategorySchema,
  amount: z.number().nonnegative(),
  currency: CurrencyCodeSchema,
  note: z.string(),
  dayId: z.string().optional(),
});

export const ChecklistNodeSchema: z.ZodType<ChecklistNode> = z.lazy(() =>
  z.object({
    id: z.string().min(1),
    text: z.string(),
    done: z.boolean(),
    children: z.array(ChecklistNodeSchema),
  }),
);

export const TripSchema = z.object({
  version: z.literal(1),
  id: z.string().min(1),
  name: z.string().min(1),
  startDate: z.string().min(1),
  baseCurrency: CurrencyCodeSchema,
  savedPlaceIds: z.array(z.string()),
  days: z.array(TripDaySchema).min(1),
  travelMode: TravelModeSchema,
  budget: BudgetSchema,
  expenses: z.array(ExpenseSchema),
  checklist: z.array(ChecklistNodeSchema),
  dayStartTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .optional(),
});

export const SharePayloadSchema = z.object({
  trip: TripSchema,
  places: z.array(PlaceSchema),
});

export type SharePayload = z.infer<typeof SharePayloadSchema>;
