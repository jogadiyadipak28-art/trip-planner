import { describe, expect, it } from 'vitest';
import { createSampleTrip } from '@/store/tripStore';
import {
  escapeIcsText,
  foldIcsLine,
  tripToIcs,
  parseIcsEvents,
  icsEventsToStops,
} from '@/lib/ics';
import { PLACES } from '@/data/places';

describe('escapeIcsText', () => {
  it('escapes backslash', () => {
    expect(escapeIcsText('C:\\path')).toBe('C:\\\\path');
  });
  it('escapes semicolons and commas', () => {
    expect(escapeIcsText('a;b,c')).toBe('a\\;b\\,c');
  });
  it('escapes newlines', () => {
    expect(escapeIcsText('line1\nline2')).toBe('line1\\nline2');
    expect(escapeIcsText('line1\r\nline2')).toBe('line1\\nline2');
  });
});

describe('foldIcsLine', () => {
  it('leaves short lines unchanged', () => {
    const short = 'SUMMARY:Hello World';
    expect(foldIcsLine(short)).toBe(short);
  });
  it('folds long lines', () => {
    const long = 'DESCRIPTION:' + 'x'.repeat(100);
    const folded = foldIcsLine(long);
    expect(folded).toContain('\r\n ');
  });
});

describe('tripToIcs', () => {
  it('generates a valid VCALENDAR string', () => {
    const trip = createSampleTrip();
    const ics = tripToIcs(trip);
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('END:VCALENDAR');
    expect(ics).toContain('BEGIN:VEVENT');
    expect(ics).toContain('END:VEVENT');
  });

  it('contains a VEVENT for each stop', () => {
    const trip = createSampleTrip();
    const ics = tripToIcs(trip);
    const totalStops = trip.days.reduce((n, d) => n + d.stops.length, 0);
    const eventCount = (ics.match(/BEGIN:VEVENT/g) ?? []).length;
    expect(eventCount).toBe(totalStops);
  });

  it('uses CRLF line endings', () => {
    const trip = createSampleTrip();
    const ics = tripToIcs(trip);
    // All lines should end with \r\n
    const lines = ics.split('\r\n');
    // Last element is empty string after trailing CRLF
    expect(lines.at(-1)).toBe('');
    expect(lines.length).toBeGreaterThan(5);
  });

  it('includes GEO field for places with coordinates', () => {
    const trip = createSampleTrip();
    const ics = tripToIcs(trip);
    expect(ics).toMatch(/^GEO:/m);
  });
});

describe('ICS round-trip', () => {
  it('parses exported ICS back into events matching the trip', () => {
    const trip = createSampleTrip();
    const ics = tripToIcs(trip);
    const events = parseIcsEvents(ics);
    const totalStops = trip.days.reduce((n, d) => n + d.stops.length, 0);
    expect(events.length).toBe(totalStops);
  });

  it('icsEventsToStops matches known places by GEO', () => {
    const trip = createSampleTrip();
    const ics = tripToIcs(trip);
    const events = parseIcsEvents(ics);
    const { placeIds, customPlaces } = icsEventsToStops(events, PLACES);
    // Most stops should resolve to known places (custom places from unknowns only)
    expect(placeIds.length).toBeGreaterThan(0);
    // Known Lisbon/Porto places should resolve without creating custom entries
    expect(customPlaces.length).toBe(0);
  });
});
