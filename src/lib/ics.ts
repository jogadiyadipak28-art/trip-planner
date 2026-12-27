import { createId } from '@/lib/id';
import { resolvePlace } from '@/store/selectors';
import type { Place, Trip } from '@/types/trip';

/** Escape text per RFC 5545. */
export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r\n|\n|\r/g, '\\n');
}

/** Fold lines at 75 octets (approximate with UTF-16 length for ASCII-heavy content). */
export function foldIcsLine(line: string): string {
  const max = 75;
  if (byteLength(line) <= max) return line;

  const parts: string[] = [];
  let current = '';
  for (const char of line) {
    const next = current + char;
    if (byteLength(next) > max) {
      parts.push(current);
      current = ` ${char}`;
    } else {
      current = next;
    }
  }
  if (current) parts.push(current);
  return parts.join('\r\n');
}

function byteLength(value: string): number {
  return new TextEncoder().encode(value).length;
}

function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T12:00:00`);
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function toIcsDateTime(date: string, time: string): string {
  const [hh = '09', mm = '00'] = time.split(':');
  return `${date.replace(/-/g, '')}T${hh}${mm}00`;
}

function addMinutes(date: string, time: string, minutes: number): string {
  const [hh = '09', mm = '00'] = time.split(':');
  const start = new Date(`${date}T${hh}:${mm}:00`);
  start.setMinutes(start.getMinutes() + minutes);
  const y = start.getFullYear();
  const mo = String(start.getMonth() + 1).padStart(2, '0');
  const d = String(start.getDate()).padStart(2, '0');
  const h = String(start.getHours()).padStart(2, '0');
  const m = String(start.getMinutes()).padStart(2, '0');
  return `${y}${mo}${d}T${h}${m}00`;
}

export function tripToIcs(trip: Trip, customPlaces: Place[] = []): string {
  const dayStart = trip.dayStartTime ?? '09:00';
  const stamp = new Date()
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Trip Planner//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];

  trip.days.forEach((day, dayIndex) => {
    const date = addDays(trip.startDate, dayIndex);
    let cursorMin = 0;

    day.stops.forEach((stop, stopIndex) => {
      const place = resolvePlace(stop.placeId, customPlaces);
      if (!place) return;

      const duration = place.durationMin > 0 ? place.durationMin : 60;
      const startTime = toIcsDateTime(date, dayStart);
      // Advance cursor by prior durations within the day for sequential times
      const start = addMinutes(date, dayStart, cursorMin);
      const end = addMinutes(date, dayStart, cursorMin + duration);
      cursorMin += duration + 15;

      const uid = `${trip.id}-${day.id}-${stopIndex}-${place.id}@trip-planner`;
      const summary = escapeIcsText(`${place.name} (${day.label})`);
      const description = escapeIcsText(
        `${place.description}\nEstimated cost: ${place.costEstimate} ${place.currency}\nEstimated duration: ${duration} min`,
      );
      const location = escapeIcsText(place.name);

      const eventLines = [
        'BEGIN:VEVENT',
        `UID:${uid}`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${start}`,
        `DTEND:${end}`,
        `SUMMARY:${summary}`,
        `LOCATION:${location}`,
        `GEO:${place.lat};${place.lng}`,
        `DESCRIPTION:${description}`,
        'END:VEVENT',
      ];

      // silence unused startTime (kept for clarity of floating local intent)
      void startTime;

      for (const line of eventLines) {
        lines.push(foldIcsLine(line));
      }
    });
  });

  lines.push('END:VCALENDAR');
  return `${lines.join('\r\n')}\r\n`;
}

export interface ParsedIcsEvent {
  summary: string;
  description: string;
  lat?: number;
  lng?: number;
  location?: string;
}

/** Minimal VEVENT parser for import. */
export function parseIcsEvents(ics: string): ParsedIcsEvent[] {
  const normalized = ics.replace(/\r\n[ \t]/g, '');
  const blocks = normalized.split('BEGIN:VEVENT').slice(1);
  const events: ParsedIcsEvent[] = [];

  for (const block of blocks) {
    const body = block.split('END:VEVENT')[0] ?? '';
    const get = (key: string): string | undefined => {
      const match = new RegExp(`^${key}(?:;[^:]*)?:(.*)$`, 'im').exec(body);
      return match?.[1]?.replace(/\\n/g, '\n').replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\\\/g, '\\');
    };

    const summary = get('SUMMARY') ?? 'Untitled';
    const description = get('DESCRIPTION') ?? '';
    const location = get('LOCATION');
    const geo = get('GEO');
    let lat: number | undefined;
    let lng: number | undefined;
    if (geo) {
      const [latRaw, lngRaw] = geo.split(';');
      lat = Number(latRaw);
      lng = Number(lngRaw);
      if (Number.isNaN(lat) || Number.isNaN(lng)) {
        lat = undefined;
        lng = undefined;
      }
    }

    events.push({ summary, description, location, lat, lng });
  }

  return events;
}

export function icsEventsToStops(
  events: ParsedIcsEvent[],
  knownPlaces: Place[],
): { placeIds: string[]; customPlaces: Place[] } {
  const placeIds: string[] = [];
  const customPlaces: Place[] = [];

  for (const event of events) {
    const byGeo =
      event.lat !== undefined && event.lng !== undefined
        ? knownPlaces.find(
            (place) =>
              Math.abs(place.lat - event.lat!) < 0.0005 &&
              Math.abs(place.lng - event.lng!) < 0.0005,
          )
        : undefined;

    const name = event.summary.replace(/\s*\(.*\)\s*$/, '').trim();
    const byName =
      byGeo ??
      knownPlaces.find(
        (place) => place.name.toLowerCase() === name.toLowerCase(),
      );

    if (byName) {
      placeIds.push(byName.id);
      continue;
    }

    const custom: Place = {
      id: createId('custom'),
      name,
      category: 'activity',
      lat: event.lat ?? 0,
      lng: event.lng ?? 0,
      description: event.description || 'Imported from ICS',
      costEstimate: 0,
      currency: 'USD',
      durationMin: 60,
    };
    customPlaces.push(custom);
    placeIds.push(custom.id);
  }

  return { placeIds, customPlaces };
}
