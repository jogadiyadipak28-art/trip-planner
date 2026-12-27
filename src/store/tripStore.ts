import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { createEmptyDay, createEmptyTrip } from '@/lib/createTrip';
import { createId } from '@/lib/id';
import type {
  Category,
  CurrencyCode,
  Expense,
  TravelMode,
  Trip,
  TripDay,
} from '@/types/trip';

interface TripState {
  trip: Trip;
  /** Places created via ICS import that aren't in the static catalog. */
  customPlaces: import('@/types/trip').Place[];
  displayCurrency: CurrencyCode;
  selectedDayId: string | null;
  selectedPlaceId: string | null;
  activeCategoryFilters: Category[];

  setTrip: (trip: Trip) => void;
  replaceTrip: (trip: Trip) => void;
  updateTripMeta: (
    patch: Partial<Pick<Trip, 'name' | 'startDate' | 'baseCurrency' | 'travelMode' | 'dayStartTime'>>,
  ) => void;
  setDisplayCurrency: (currency: CurrencyCode) => void;
  setSelectedDayId: (dayId: string | null) => void;
  setSelectedPlaceId: (placeId: string | null) => void;
  setCategoryFilters: (categories: Category[]) => void;
  toggleCategoryFilter: (category: Category) => void;

  toggleSavedPlace: (placeId: string) => void;
  savePlace: (placeId: string) => void;
  unsavePlace: (placeId: string) => void;

  addDay: () => void;
  deleteDay: (dayId: string) => void;
  renameDay: (dayId: string, label: string) => void;
  setDays: (days: TripDay[]) => void;

  addStopToDay: (dayId: string, placeId: string, index?: number) => void;
  removeStop: (dayId: string, stopIndex: number) => void;
  moveStop: (
    fromDayId: string,
    fromIndex: number,
    toDayId: string,
    toIndex: number,
  ) => void;
  setTravelMode: (mode: TravelMode) => void;
  setStopTravelModeOverride: (
    dayId: string,
    stopIndex: number,
    mode: TravelMode | undefined,
  ) => void;

  setBudgetTotal: (total: number) => void;
  setCategoryBudget: (category: Category, amount: number | undefined) => void;
  addExpense: (expense: Omit<Expense, 'id'> & { id?: string }) => void;
  updateExpense: (id: string, patch: Partial<Omit<Expense, 'id'>>) => void;
  removeExpense: (id: string) => void;

  setChecklist: (checklist: Trip['checklist']) => void;
  loadSampleTrip: () => void;
  resetTrip: () => void;
  upsertCustomPlaces: (places: import('@/types/trip').Place[]) => void;
}

function withSelectedDay(trip: Trip, selectedDayId: string | null): string | null {
  if (selectedDayId && trip.days.some((day) => day.id === selectedDayId)) {
    return selectedDayId;
  }
  return trip.days[0]?.id ?? null;
}

export const useTripStore = create<TripState>()(
  persist(
    (set, get) => {
      const initial = createEmptyTrip();

      return {
        trip: initial,
        customPlaces: [],
        displayCurrency: initial.baseCurrency,
        selectedDayId: initial.days[0]?.id ?? null,
        selectedPlaceId: null,
        activeCategoryFilters: [],

        setTrip: (trip) =>
          set({
            trip,
            selectedDayId: withSelectedDay(trip, get().selectedDayId),
          }),

        replaceTrip: (trip) =>
          set({
            trip,
            selectedDayId: trip.days[0]?.id ?? null,
            selectedPlaceId: null,
            displayCurrency: trip.baseCurrency,
          }),

        updateTripMeta: (patch) =>
          set((state) => ({
            trip: { ...state.trip, ...patch },
          })),

        setDisplayCurrency: (currency) => set({ displayCurrency: currency }),

        setSelectedDayId: (dayId) => set({ selectedDayId: dayId }),

        setSelectedPlaceId: (placeId) => set({ selectedPlaceId: placeId }),

        setCategoryFilters: (categories) =>
          set({ activeCategoryFilters: categories }),

        toggleCategoryFilter: (category) =>
          set((state) => {
            const has = state.activeCategoryFilters.includes(category);
            return {
              activeCategoryFilters: has
                ? state.activeCategoryFilters.filter((c) => c !== category)
                : [...state.activeCategoryFilters, category],
            };
          }),

        toggleSavedPlace: (placeId) => {
          const { trip } = get();
          if (trip.savedPlaceIds.includes(placeId)) {
            get().unsavePlace(placeId);
          } else {
            get().savePlace(placeId);
          }
        },

        savePlace: (placeId) =>
          set((state) => {
            if (state.trip.savedPlaceIds.includes(placeId)) return state;
            return {
              trip: {
                ...state.trip,
                savedPlaceIds: [...state.trip.savedPlaceIds, placeId],
              },
            };
          }),

        unsavePlace: (placeId) =>
          set((state) => ({
            trip: {
              ...state.trip,
              savedPlaceIds: state.trip.savedPlaceIds.filter((id) => id !== placeId),
            },
          })),

        addDay: () =>
          set((state) => {
            const day = createEmptyDay(state.trip.days.length);
            return {
              trip: { ...state.trip, days: [...state.trip.days, day] },
              selectedDayId: day.id,
            };
          }),

        deleteDay: (dayId) =>
          set((state) => {
            if (state.trip.days.length <= 1) return state;
            const days = state.trip.days.filter((day) => day.id !== dayId);
            return {
              trip: { ...state.trip, days },
              selectedDayId: withSelectedDay(
                { ...state.trip, days },
                state.selectedDayId === dayId ? null : state.selectedDayId,
              ),
            };
          }),

        renameDay: (dayId, label) =>
          set((state) => ({
            trip: {
              ...state.trip,
              days: state.trip.days.map((day) =>
                day.id === dayId ? { ...day, label } : day,
              ),
            },
          })),

        setDays: (days) =>
          set((state) => ({
            trip: { ...state.trip, days },
            selectedDayId: withSelectedDay({ ...state.trip, days }, state.selectedDayId),
          })),

        addStopToDay: (dayId, placeId, index) =>
          set((state) => ({
            trip: {
              ...state.trip,
              days: state.trip.days.map((day) => {
                if (day.id !== dayId) return day;
                const stops = [...day.stops];
                const insertAt =
                  index === undefined || index < 0 || index > stops.length
                    ? stops.length
                    : index;
                stops.splice(insertAt, 0, { placeId });
                return { ...day, stops };
              }),
              savedPlaceIds: state.trip.savedPlaceIds.includes(placeId)
                ? state.trip.savedPlaceIds
                : [...state.trip.savedPlaceIds, placeId],
            },
            selectedDayId: dayId,
            selectedPlaceId: placeId,
          })),

        removeStop: (dayId, stopIndex) =>
          set((state) => ({
            trip: {
              ...state.trip,
              days: state.trip.days.map((day) => {
                if (day.id !== dayId) return day;
                return {
                  ...day,
                  stops: day.stops.filter((_, i) => i !== stopIndex),
                };
              }),
            },
          })),

        moveStop: (fromDayId, fromIndex, toDayId, toIndex) =>
          set((state) => {
            const days = state.trip.days.map((day) => ({
              ...day,
              stops: [...day.stops],
            }));
            const fromDay = days.find((day) => day.id === fromDayId);
            const toDay = days.find((day) => day.id === toDayId);
            if (!fromDay || !toDay) return state;
            if (
              fromIndex < 0 ||
              fromIndex >= fromDay.stops.length ||
              toIndex < 0
            ) {
              return state;
            }

            const [moved] = fromDay.stops.splice(fromIndex, 1);
            if (!moved) return state;

            let insertAt = toIndex;
            if (fromDayId === toDayId && fromIndex < toIndex) {
              insertAt = toIndex - 1;
            }
            insertAt = Math.max(0, Math.min(insertAt, toDay.stops.length));
            toDay.stops.splice(insertAt, 0, moved);

            return {
              trip: { ...state.trip, days },
              selectedDayId: toDayId,
              selectedPlaceId: moved.placeId,
            };
          }),

        setTravelMode: (mode) =>
          set((state) => ({
            trip: { ...state.trip, travelMode: mode },
          })),

        setStopTravelModeOverride: (dayId, stopIndex, mode) =>
          set((state) => ({
            trip: {
              ...state.trip,
              days: state.trip.days.map((day) => {
                if (day.id !== dayId) return day;
                return {
                  ...day,
                  stops: day.stops.map((stop, i) =>
                    i === stopIndex
                      ? { ...stop, travelModeOverride: mode }
                      : stop,
                  ),
                };
              }),
            },
          })),

        setBudgetTotal: (total) =>
          set((state) => ({
            trip: {
              ...state.trip,
              budget: { ...state.trip.budget, total },
            },
          })),

        setCategoryBudget: (category, amount) =>
          set((state) => {
            const perCategory = { ...state.trip.budget.perCategory };
            if (amount === undefined) {
              delete perCategory[category];
            } else {
              perCategory[category] = amount;
            }
            return {
              trip: {
                ...state.trip,
                budget: { ...state.trip.budget, perCategory },
              },
            };
          }),

        addExpense: (expense) =>
          set((state) => ({
            trip: {
              ...state.trip,
              expenses: [
                ...state.trip.expenses,
                { ...expense, id: expense.id ?? createId('exp') },
              ],
            },
          })),

        updateExpense: (id, patch) =>
          set((state) => ({
            trip: {
              ...state.trip,
              expenses: state.trip.expenses.map((expense) =>
                expense.id === id ? { ...expense, ...patch } : expense,
              ),
            },
          })),

        removeExpense: (id) =>
          set((state) => ({
            trip: {
              ...state.trip,
              expenses: state.trip.expenses.filter((expense) => expense.id !== id),
            },
          })),

        setChecklist: (checklist) =>
          set((state) => ({
            trip: { ...state.trip, checklist },
          })),

        loadSampleTrip: () => {
          const sample = createSampleTrip();
          set({
            trip: sample,
            selectedDayId: sample.days[0]?.id ?? null,
            selectedPlaceId: null,
            displayCurrency: sample.baseCurrency,
            customPlaces: [],
          });
        },

        resetTrip: () => {
          const trip = createEmptyTrip();
          set({
            trip,
            customPlaces: [],
            selectedDayId: trip.days[0]?.id ?? null,
            selectedPlaceId: null,
            displayCurrency: trip.baseCurrency,
            activeCategoryFilters: [],
          });
        },

        upsertCustomPlaces: (places) =>
          set((state) => {
            const byId = new Map(state.customPlaces.map((p) => [p.id, p]));
            for (const place of places) {
              byId.set(place.id, place);
            }
            return { customPlaces: [...byId.values()] };
          }),
      };
    },
    {
      name: 'trip-planner-trip',
      partialize: (state) => ({
        trip: state.trip,
        customPlaces: state.customPlaces,
        displayCurrency: state.displayCurrency,
        selectedDayId: state.selectedDayId,
        activeCategoryFilters: state.activeCategoryFilters,
      }),
    },
  ),
);

/** Seeds a 3-day Lisbon → Porto demo itinerary. */
export function createSampleTrip(): Trip {
  const day1 = createEmptyDay(0);
  const day2 = createEmptyDay(1);
  const day3 = createEmptyDay(2);
  day1.label = 'Lisbon highlights';
  day2.label = 'Belém & nightlife';
  day3.label = 'Porto day';

  day1.stops = [
    { placeId: 'lis-comercio' },
    { placeId: 'lis-castelo' },
    { placeId: 'lis-time-out' },
    { placeId: 'lis-alfama' },
  ];
  day2.stops = [
    { placeId: 'lis-jeronimos' },
    { placeId: 'lis-pasteis' },
    { placeId: 'lis-tower' },
    { placeId: 'lis-bairro' },
  ];
  day3.stops = [
    { placeId: 'porto-ribeira' },
    { placeId: 'porto-luis' },
    { placeId: 'porto-gaia-caves' },
    { placeId: 'porto-francesinha' },
  ];

  return createEmptyTrip({
    name: 'Portugal long weekend',
    startDate: '2026-06-12',
    baseCurrency: 'EUR',
    travelMode: 'transit',
    savedPlaceIds: [
      'lis-comercio',
      'lis-castelo',
      'lis-time-out',
      'lis-alfama',
      'lis-jeronimos',
      'lis-pasteis',
      'lis-tower',
      'lis-bairro',
      'porto-ribeira',
      'porto-luis',
      'porto-gaia-caves',
      'porto-francesinha',
      'lis-hotel-baixa',
      'porto-hotel-ribeira',
    ],
    days: [day1, day2, day3],
    budget: {
      total: 900,
      perCategory: {
        food: 250,
        activity: 150,
        stay: 400,
        transport: 80,
        sight: 40,
        shopping: 50,
      },
    },
    expenses: [
      {
        id: 'exp-metro',
        category: 'transport',
        amount: 12,
        currency: 'EUR',
        note: 'Metro day passes (estimated)',
        dayId: day1.id,
      },
      {
        id: 'exp-coffee',
        category: 'food',
        amount: 18,
        currency: 'USD',
        note: 'Coffee stops (estimated)',
        dayId: day2.id,
      },
    ],
    checklist: [
      {
        id: 'sample-docs',
        text: 'Documents',
        done: false,
        children: [
          { id: 'sample-passport', text: 'Passport', done: true, children: [] },
          { id: 'sample-tickets', text: 'Train tickets', done: false, children: [] },
        ],
      },
      {
        id: 'sample-pack',
        text: 'Packing',
        done: false,
        children: [
          { id: 'sample-shoes', text: 'Walking shoes', done: false, children: [] },
          { id: 'sample-adapter', text: 'EU adapter', done: true, children: [] },
        ],
      },
    ],
  });
}
