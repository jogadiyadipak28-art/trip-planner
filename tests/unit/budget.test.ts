import { describe, expect, it } from 'vitest';
import { summarizeBudget } from '@/lib/budget';
import { createSampleTrip } from '@/store/tripStore';

describe('summarizeBudget', () => {
  it('includes planned stop costs and manual expenses', () => {
    const trip = createSampleTrip();
    const summary = summarizeBudget(trip, 'EUR');
    expect(summary.plannedTotal).toBeGreaterThan(0);
    expect(summary.actualTotal).toBeGreaterThan(0);
    expect(summary.spentTotal).toBeCloseTo(
      summary.plannedTotal + summary.actualTotal,
      6,
    );
  });

  it('display currency changes amounts without mutating stored budget', () => {
    const trip = createSampleTrip();
    const eur = summarizeBudget(trip, 'EUR');
    const usd = summarizeBudget(trip, 'USD');
    expect(trip.baseCurrency).toBe('EUR');
    expect(trip.budget.total).toBe(900);
    expect(usd.budgetTotal).not.toBeCloseTo(eur.budgetTotal, 2);
  });
});
