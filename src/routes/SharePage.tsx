import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { TripMap } from '@/components/map/TripMap';
import { EmptyState } from '@/components/common/EmptyState';
import { EstimateBadge } from '@/components/common/EstimateBadge';
import { TravelLeg } from '@/components/planner/TravelLeg';
import { formatMoney } from '@/data/rates';
import {
  decodeSharePayload,
  buildShareUrl,
  SHARE_SIZE_WARN,
} from '@/lib/share';
import { useTripStore } from '@/store/tripStore';
import { CATEGORY_COLORS, CATEGORY_LABELS } from '@/types/trip';
import type { Place, Trip } from '@/types/trip';

function resolveStopPlace(placeId: string, places: Place[]): Place | undefined {
  return places.find((p) => p.id === placeId);
}

function ShareItinerary({ trip, places }: { trip: Trip; places: Place[] }) {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-display text-2xl font-semibold">{trip.name}</h1>
          <EstimateBadge label="read-only" />
        </div>
        <p className="text-sm text-fg-muted">
          {trip.startDate} · {trip.days.length} day
          {trip.days.length !== 1 ? 's' : ''} · Mode: {trip.travelMode} ·
          Budget: {formatMoney(trip.budget.total, trip.baseCurrency)}{' '}
          <EstimateBadge />
        </p>
      </header>

      {trip.days.map((day) => (
        <section
          key={day.id}
          className="rounded-xl border border-border bg-bg-elevated p-4 shadow-sm"
        >
          <h2 className="font-display text-lg font-semibold">{day.label}</h2>
          {day.stops.length === 0 ? (
            <p className="mt-2 text-sm text-fg-muted">No stops.</p>
          ) : (
            <ol className="mt-3 space-y-2">
              {day.stops.map((stop, i) => {
                const place = resolveStopPlace(stop.placeId, places);
                if (!place) return null;
                const prev =
                  i > 0
                    ? resolveStopPlace(day.stops[i - 1]!.placeId, places)
                    : undefined;
                return (
                  <li key={`${day.id}-${i}`}>
                    {prev ? (
                      <TravelLeg
                        from={prev}
                        to={place}
                        mode={stop.travelModeOverride ?? trip.travelMode}
                        readOnly
                      />
                    ) : null}
                    <div className="flex items-start gap-3 rounded-lg border border-border bg-bg px-3 py-2">
                      <span className="mt-1 text-sm font-semibold text-fg-muted">
                        {i + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{
                              background: CATEGORY_COLORS[place.category],
                            }}
                            aria-hidden
                          />
                          <span className="font-medium text-fg">
                            {place.name}
                          </span>
                          <span className="text-xs text-fg-muted">
                            {CATEGORY_LABELS[place.category]}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-fg-muted">
                          {place.description}
                        </p>
                        <p className="mt-0.5 text-xs text-fg-muted">
                          {place.durationMin > 0
                            ? `${place.durationMin} min · `
                            : ''}
                          {formatMoney(place.costEstimate, place.currency)}{' '}
                          <EstimateBadge />
                        </p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      ))}
    </div>
  );
}

export function SharePage() {
  const { payload } = useParams<{ payload: string }>();
  const [copied, setCopied] = useState(false);

  const setTrip = useTripStore((s) => s.setTrip);
  const replaceTrip = useTripStore((s) => s.replaceTrip);
  const upsertCustomPlaces = useTripStore((s) => s.upsertCustomPlaces);
  const savedTrip = useTripStore((s) => s.trip);
  const originalTripRef = useRef(savedTrip);

  const decoded = useMemo(() => {
    if (!payload) return null;
    return decodeSharePayload(payload);
  }, [payload]);

  // Temporarily load the shared trip into the store so TripMap can render it.
  // Restore the original trip on unmount.
  useEffect(() => {
    if (!decoded?.ok) return;
    const { trip, places } = decoded.payload;
    upsertCustomPlaces(places);
    setTrip(trip);
    return () => {
      setTrip(originalTripRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [decoded]);

  const shareUrl = payload ? buildShareUrl(payload) : '';
  const oversized = shareUrl.length > SHARE_SIZE_WARN;

  const handleCopy = () => {
    void navigator.clipboard.writeText(shareUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleOpenAsCopy = () => {
    if (!decoded?.ok) return;
    const { trip, places } = decoded.payload;
    upsertCustomPlaces(places);
    // replaceTrip resets selectedDay/currency and prevents restore on unmount
    originalTripRef.current = trip;
    replaceTrip(trip);
  };

  if (!payload) {
    return (
      <div className="flex min-h-full items-center justify-center bg-bg p-6">
        <EmptyState
          title="Invalid share link"
          description="This share URL is missing a payload. Ask the trip owner for a fresh link."
          action={
            <Link to="/" className="text-sm font-medium text-accent underline">
              Back to planner
            </Link>
          }
        />
      </div>
    );
  }

  if (!decoded) {
    return (
      <div className="flex h-full items-center justify-center bg-bg p-6">
        <p className="text-fg-muted">Decoding…</p>
      </div>
    );
  }

  if (!decoded.ok) {
    return (
      <div className="flex min-h-full items-center justify-center bg-bg p-6">
        <EmptyState
          title="Corrupted or invalid share link"
          description={decoded.error}
          action={
            <Link to="/" className="text-sm font-medium text-accent underline">
              Back to planner
            </Link>
          }
        />
      </div>
    );
  }

  const { trip, places } = decoded.payload;

  return (
    <div className="min-h-full bg-bg text-fg">
      {/* Top bar */}
      <div className="sticky top-0 z-50 border-b border-border bg-bg-elevated px-4 py-2 shadow-sm">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3">
          <span className="font-display text-lg font-semibold tracking-tight">
            Trip Planner
          </span>
          <span className="estimate-badge hidden sm:inline-flex">
            read-only view
          </span>

          <div className="ml-auto flex flex-wrap items-center gap-2">
            {oversized && (
              <span className="rounded-full border border-warning px-2 py-0.5 text-xs text-warning">
                Long URL — may not work in all apps
              </span>
            )}
            <button
              type="button"
              onClick={handleCopy}
              className="rounded-lg border border-border bg-bg px-3 py-1.5 text-sm font-medium hover:bg-bg-muted"
            >
              {copied ? '✓ Copied!' : 'Copy share link'}
            </button>
            <Link
              to="/"
              onClick={handleOpenAsCopy}
              className="rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-accent-fg"
            >
              Open as my copy
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-5xl grid-cols-1 gap-6 p-4 lg:grid-cols-[1fr_1fr]">
        {/* Read-only map */}
        <div className="h-[380px] overflow-hidden rounded-xl border border-border lg:sticky lg:top-[3.5rem] lg:h-[calc(100vh-5rem)]">
          <TripMap readOnly />
        </div>

        {/* Itinerary list */}
        <div>
          <ShareItinerary trip={trip} places={places} />
        </div>
      </div>
    </div>
  );
}
