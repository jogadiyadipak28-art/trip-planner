import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EmptyState } from '@/components/common/EmptyState';
import { EstimateBadge } from '@/components/common/EstimateBadge';
import { convertCurrency, formatMoney } from '@/data/rates';
import { summarizeBudget } from '@/lib/budget';
import { createId } from '@/lib/id';
import { useTripStore } from '@/store/tripStore';
import {
  CATEGORIES,
  CATEGORY_COLORS,
  CATEGORY_LABELS,
  CURRENCIES,
  type Category,
  type CurrencyCode,
} from '@/types/trip';

function ProgressBar({ ratio }: { ratio: number }) {
  const pct = Math.min(100, Math.round(ratio * 100));
  const tone =
    ratio > 1 ? 'bg-danger' : ratio >= 0.8 ? 'bg-warning' : 'bg-success';

  return (
    <div
      className="h-3 w-full overflow-hidden rounded-full bg-bg-muted"
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label="Budget used"
    >
      <div className={`h-full ${tone}`} style={{ width: `${Math.min(pct, 100)}%` }} />
    </div>
  );
}

export function BudgetPanel() {
  const trip = useTripStore((s) => s.trip);
  const customPlaces = useTripStore((s) => s.customPlaces);
  const displayCurrency = useTripStore((s) => s.displayCurrency);
  const setDisplayCurrency = useTripStore((s) => s.setDisplayCurrency);
  const setBudgetTotal = useTripStore((s) => s.setBudgetTotal);
  const setCategoryBudget = useTripStore((s) => s.setCategoryBudget);
  const addExpense = useTripStore((s) => s.addExpense);
  const removeExpense = useTripStore((s) => s.removeExpense);
  const updateTripMeta = useTripStore((s) => s.updateTripMeta);

  const [amount, setAmount] = useState('20');
  const [currency, setCurrency] = useState<CurrencyCode>(trip.baseCurrency);
  const [category, setCategory] = useState<Category>('food');
  const [note, setNote] = useState('');

  const summary = useMemo(
    () => summarizeBudget(trip, displayCurrency, customPlaces),
    [trip, displayCurrency, customPlaces],
  );

  const barData = summary.byCategory
    .filter((row) => row.budget > 0 || row.total > 0)
    .map((row) => ({
      name: CATEGORY_LABELS[row.category],
      budget: Number(row.budget.toFixed(2)),
      actual: Number(row.total.toFixed(2)),
      fill: CATEGORY_COLORS[row.category],
    }));

  const donutData = summary.byCategory
    .filter((row) => row.total > 0)
    .map((row) => ({
      name: CATEGORY_LABELS[row.category],
      value: Number(row.total.toFixed(2)),
      color: CATEGORY_COLORS[row.category],
    }));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-display text-lg font-semibold">Budget</h3>
        <EstimateBadge />
        <label className="ml-auto inline-flex items-center gap-1 text-xs text-fg-muted">
          Display
          <select
            value={displayCurrency}
            onChange={(event) =>
              setDisplayCurrency(event.target.value as CurrencyCode)
            }
            className="rounded border border-border bg-bg px-1 py-1 text-sm text-fg"
            aria-label="Display currency"
          >
            {CURRENCIES.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          <span className="text-fg-muted">Total budget ({trip.baseCurrency})</span>
          <input
            type="number"
            min={0}
            value={trip.budget.total}
            onChange={(event) => setBudgetTotal(Number(event.target.value) || 0)}
            className="mt-1 w-full rounded-lg border border-border bg-bg px-2 py-1.5"
          />
        </label>
        <label className="text-sm">
          <span className="text-fg-muted">Base currency (stored)</span>
          <select
            value={trip.baseCurrency}
            onChange={(event) =>
              updateTripMeta({
                baseCurrency: event.target.value as CurrencyCode,
              })
            }
            className="mt-1 w-full rounded-lg border border-border bg-bg px-2 py-1.5"
          >
            {CURRENCIES.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-sm">
          <span>
            Spent {formatMoney(summary.spentTotal, displayCurrency)} /{' '}
            {formatMoney(summary.budgetTotal, displayCurrency)}
          </span>
          <span className="text-fg-muted">
            {Math.round(summary.ratio * 100)}%
          </span>
        </div>
        <ProgressBar ratio={summary.ratio} />
        <p className="text-xs text-fg-muted">
          Planned stops {formatMoney(summary.plannedTotal, displayCurrency)} ·
          Manual {formatMoney(summary.actualTotal, displayCurrency)} · Remaining{' '}
          {formatMoney(summary.remaining, displayCurrency)}
        </p>
      </div>

      <div>
        <h4 className="mb-2 text-sm font-semibold">Per-category budgets</h4>
        <div className="grid gap-2 sm:grid-cols-2">
          {CATEGORIES.map((cat) => (
            <label key={cat} className="text-xs">
              <span className="text-fg-muted">{CATEGORY_LABELS[cat]}</span>
              <input
                type="number"
                min={0}
                value={trip.budget.perCategory[cat] ?? ''}
                placeholder="—"
                onChange={(event) => {
                  const raw = event.target.value;
                  setCategoryBudget(
                    cat,
                    raw === '' ? undefined : Number(raw) || 0,
                  );
                }}
                className="mt-1 w-full rounded-lg border border-border bg-bg px-2 py-1"
              />
            </label>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-border p-3">
        <h4 className="mb-2 text-sm font-semibold">Add expense</h4>
        <form
          className="grid gap-2 sm:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            addExpense({
              id: createId('exp'),
              category,
              amount: Number(amount) || 0,
              currency,
              note: note || 'Manual expense (estimated)',
            });
            setNote('');
          }}
        >
          <input
            type="number"
            min={0}
            step="0.01"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            className="rounded-lg border border-border bg-bg px-2 py-1.5 text-sm"
            aria-label="Expense amount"
            required
          />
          <select
            value={currency}
            onChange={(event) =>
              setCurrency(event.target.value as CurrencyCode)
            }
            className="rounded-lg border border-border bg-bg px-2 py-1.5 text-sm"
            aria-label="Expense currency"
          >
            {CURRENCIES.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value as Category)}
            className="rounded-lg border border-border bg-bg px-2 py-1.5 text-sm"
            aria-label="Expense category"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_LABELS[cat]}
              </option>
            ))}
          </select>
          <input
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Note"
            className="rounded-lg border border-border bg-bg px-2 py-1.5 text-sm"
          />
          <button
            type="submit"
            className="rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-accent-fg sm:col-span-2"
          >
            Add expense
          </button>
        </form>
      </div>

      <div>
        <h4 className="mb-2 text-sm font-semibold">Expenses</h4>
        {trip.expenses.length === 0 ? (
          <EmptyState
            title="No expenses yet"
            description="Log a purchase in any currency. Amounts convert with mock rates."
          />
        ) : (
          <ul className="space-y-2">
            {trip.expenses.map((expense) => (
              <li
                key={expense.id}
                className="flex items-start justify-between gap-2 rounded-lg border border-border bg-bg-elevated px-3 py-2 text-sm"
              >
                <div>
                  <p className="font-medium">
                    {formatMoney(expense.amount, expense.currency)}
                    {expense.currency !== displayCurrency ? (
                      <span className="text-fg-muted">
                        {' '}
                        →{' '}
                        {formatMoney(
                          convertCurrency(
                            expense.amount,
                            expense.currency,
                            displayCurrency,
                          ),
                          displayCurrency,
                        )}
                      </span>
                    ) : null}
                  </p>
                  <p className="text-xs text-fg-muted">
                    {CATEGORY_LABELS[expense.category]} · {expense.note}{' '}
                    <EstimateBadge />
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => removeExpense(expense.id)}
                  className="text-xs text-fg-muted hover:text-danger"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="h-56 rounded-xl border border-border p-2">
          <p className="px-2 text-xs font-semibold text-fg-muted">
            Budget vs actual (estimated)
          </p>
          {barData.length === 0 ? (
            <p className="p-4 text-sm text-fg-muted">No spend yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height="90%">
              <BarChart data={barData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="budget" fill="#94a3b8" name="Budget" />
                <Bar dataKey="actual" name="Actual" fill="#0f6b5c" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
        <div className="h-56 rounded-xl border border-border p-2">
          <p className="px-2 text-xs font-semibold text-fg-muted">
            Spend share (estimated)
          </p>
          {donutData.length === 0 ? (
            <p className="p-4 text-sm text-fg-muted">No spend yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height="90%">
              <PieChart>
                <Pie
                  data={donutData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={45}
                  outerRadius={70}
                  paddingAngle={2}
                >
                  {donutData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
