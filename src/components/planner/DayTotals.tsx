import { convertCurrency, formatMoney } from '@/data/rates';
import { estimateTravel } from '@/lib/geo';
import type { CurrencyCode, Place, TravelMode, TripDay } from '@/types/trip';

interface DayTotalsProps {
  day: TripDay;
  places: Place[];
  travelMode: TravelMode;
  baseCurrency: CurrencyCode;
  displayCurrency: CurrencyCode;
}

export function DayTotals({
  day,
  places,
  travelMode,
  baseCurrency,
  displayCurrency,
}: DayTotalsProps) {
  const visitMin = places.reduce((s, p) => s + p.durationMin, 0);
  let travelMin = 0;
  for (let i = 0; i < places.length - 1; i++) {
    const from = places[i]!;
    const to = places[i + 1]!;
    const legMode = day.stops[i + 1]?.travelModeOverride ?? travelMode;
    travelMin += estimateTravel(from, to, legMode).durationMin;
  }

  const totalMin = visitMin + travelMin;
  const hours = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  const timeLabel = hours > 0
    ? (mins > 0 ? `~${hours}h ${mins}m` : `~${hours}h`)
    : `~${mins}m`;

  const costBase = places.reduce(
    (s, p) => s + convertCurrency(p.costEstimate, p.currency, baseCurrency),
    0,
  );
  const costDisplay = convertCurrency(costBase, baseCurrency, displayCurrency);

  if (places.length === 0) return null;

  return (
    <div className="mt-2 flex items-center justify-between border-t border-border/60 pt-2 text-xs text-fg-muted">
      <span>{places.length} stop{places.length !== 1 ? 's' : ''}</span>
      <span className="flex items-center gap-2">
        <span>{timeLabel}</span>
        <span className="font-medium text-fg/70">
          {formatMoney(costDisplay, displayCurrency)}
        </span>
      </span>
    </div>
  );
}
