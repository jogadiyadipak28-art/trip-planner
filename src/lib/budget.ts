import { convertCurrency } from '@/data/rates';
import { resolvePlace } from '@/store/selectors';
import type {
  Category,
  CurrencyCode,
  Expense,
  Place,
  Trip,
} from '@/types/trip';
import { CATEGORIES } from '@/types/trip';

export interface CategorySpend {
  category: Category;
  budget: number;
  planned: number;
  actual: number;
  /** planned + actual in base currency */
  total: number;
}

export interface BudgetSummary {
  baseCurrency: CurrencyCode;
  displayCurrency: CurrencyCode;
  budgetTotal: number;
  plannedTotal: number;
  actualTotal: number;
  spentTotal: number;
  remaining: number;
  ratio: number;
  byCategory: CategorySpend[];
}

export function collectPlannedCosts(
  trip: Trip,
  customPlaces: Place[] = [],
): Array<{ category: Category; amountBase: number }> {
  const items: Array<{ category: Category; amountBase: number }> = [];
  for (const day of trip.days) {
    for (const stop of day.stops) {
      const place = resolvePlace(stop.placeId, customPlaces);
      if (!place) continue;
      items.push({
        category: place.category,
        amountBase: convertCurrency(
          place.costEstimate,
          place.currency,
          trip.baseCurrency,
        ),
      });
    }
  }
  return items;
}

export function summarizeBudget(
  trip: Trip,
  displayCurrency: CurrencyCode,
  customPlaces: Place[] = [],
): BudgetSummary {
  const plannedItems = collectPlannedCosts(trip, customPlaces);
  const plannedByCategory = Object.fromEntries(
    CATEGORIES.map((c) => [c, 0]),
  ) as Record<Category, number>;
  for (const item of plannedItems) {
    plannedByCategory[item.category] += item.amountBase;
  }

  const actualByCategory = Object.fromEntries(
    CATEGORIES.map((c) => [c, 0]),
  ) as Record<Category, number>;
  for (const expense of trip.expenses) {
    actualByCategory[expense.category] += convertCurrency(
      expense.amount,
      expense.currency,
      trip.baseCurrency,
    );
  }

  const byCategory: CategorySpend[] = CATEGORIES.map((category) => {
    const budget = trip.budget.perCategory[category] ?? 0;
    const planned = plannedByCategory[category];
    const actual = actualByCategory[category];
    return {
      category,
      budget,
      planned,
      actual,
      total: planned + actual,
    };
  });

  const plannedTotal = byCategory.reduce((sum, row) => sum + row.planned, 0);
  const actualTotal = byCategory.reduce((sum, row) => sum + row.actual, 0);
  const spentTotal = plannedTotal + actualTotal;
  const budgetTotal = trip.budget.total;
  const remaining = budgetTotal - spentTotal;
  const ratio = budgetTotal > 0 ? spentTotal / budgetTotal : 0;

  const toDisplay = (amount: number) =>
    convertCurrency(amount, trip.baseCurrency, displayCurrency);

  return {
    baseCurrency: trip.baseCurrency,
    displayCurrency,
    budgetTotal: toDisplay(budgetTotal),
    plannedTotal: toDisplay(plannedTotal),
    actualTotal: toDisplay(actualTotal),
    spentTotal: toDisplay(spentTotal),
    remaining: toDisplay(remaining),
    ratio,
    byCategory: byCategory.map((row) => ({
      ...row,
      budget: toDisplay(row.budget),
      planned: toDisplay(row.planned),
      actual: toDisplay(row.actual),
      total: toDisplay(row.total),
    })),
  };
}

export function expenseInBase(expense: Expense, base: CurrencyCode): number {
  return convertCurrency(expense.amount, expense.currency, base);
}
