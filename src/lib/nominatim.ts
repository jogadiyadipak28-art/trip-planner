import { createId } from '@/lib/id';
import type { Category, CurrencyCode, Place } from '@/types/trip';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface NominatimResult {
  place_id: number;
  osm_type: string;
  osm_id: number;
  lat: string;
  lon: string;
  display_name: string;
  name: string;
  type: string;
  class: string;
  importance: number;
  address?: Record<string, string>;
}

/**
 * A search result that is just a navigation target (city, country, district).
 * Selecting it flies the map there but does NOT create a Place card.
 */
export interface NavigationResult {
  kind: 'navigation';
  id: string;
  name: string;
  description: string;
  lat: number;
  lng: number;
  locationType: string; // 'City' | 'Town' | 'Country' | 'Region' etc.
}

/**
 * A search result that is an actual visitable place (museum, restaurant, hotel…).
 * Selecting it creates a Place and opens the popover.
 */
export interface PlaceResult {
  kind: 'place';
  place: Place;
  /** Short subtitle shown in the dropdown (neighbourhood, city, country). */
  subtitle: string;
}

export type SearchResult = NavigationResult | PlaceResult;

export interface SearchOptions {
  limit?: number;
  countryCodes?: string[];
}

// ---------------------------------------------------------------------------
// OSM administrative / boundary classes — these are navigation targets only
// ---------------------------------------------------------------------------
const ADMIN_CLASSES = new Set(['place', 'boundary', 'admin_level']);
const ADMIN_TYPES = new Set([
  'city', 'town', 'village', 'hamlet', 'suburb', 'neighbourhood',
  'municipality', 'county', 'state', 'region', 'province',
  'country', 'island', 'continent', 'administrative',
  'district', 'borough', 'quarter',
]);

function isAdministrative(osmClass: string, osmType: string): boolean {
  return ADMIN_CLASSES.has(osmClass) || ADMIN_TYPES.has(osmType);
}

function locationType(osmType: string): string {
  const map: Record<string, string> = {
    city: 'City', town: 'Town', village: 'Village', hamlet: 'Village',
    suburb: 'Suburb', neighbourhood: 'Neighbourhood', district: 'District',
    borough: 'Borough', quarter: 'Quarter', county: 'County',
    state: 'State / Province', province: 'State / Province',
    region: 'Region', country: 'Country', island: 'Island',
    administrative: 'Area', municipality: 'Municipality',
  };
  return map[osmType] ?? 'Area';
}

// ---------------------------------------------------------------------------
// OSM type → app Category (for real venues only)
// ---------------------------------------------------------------------------
function osmTypeToCategory(osmClass: string, osmType: string): Category {
  // Food & drink
  if (osmClass === 'amenity' && [
    'restaurant', 'cafe', 'bar', 'fast_food', 'food_court',
    'pub', 'biergarten', 'ice_cream', 'bakery',
  ].includes(osmType)) return 'food';

  // Stay / accommodation
  if (osmClass === 'tourism' && [
    'hotel', 'motel', 'hostel', 'guest_house',
    'apartment', 'camp_site', 'resort', 'chalet',
  ].includes(osmType)) return 'stay';
  if (osmClass === 'amenity' && osmType === 'hotel') return 'stay';

  // Transport hubs
  if (
    (osmClass === 'railway' && ['station', 'halt', 'tram_stop'].includes(osmType)) ||
    (osmClass === 'aeroway' && osmType === 'aerodrome') ||
    (osmClass === 'amenity' && ['bus_station', 'ferry_terminal'].includes(osmType)) ||
    osmClass === 'public_transport'
  ) return 'transport';

  // Shopping
  if (
    osmClass === 'shop' ||
    (osmClass === 'amenity' && ['marketplace', 'mall'].includes(osmType))
  ) return 'shopping';

  // Sights / attractions
  if (
    osmClass === 'tourism' ||
    osmClass === 'historic' ||
    (osmClass === 'amenity' && [
      'place_of_worship', 'theatre', 'cinema',
      'library', 'arts_centre', 'museum',
    ].includes(osmType)) ||
    (osmClass === 'leisure' && [
      'park', 'garden', 'nature_reserve', 'stadium',
    ].includes(osmType)) ||
    osmClass === 'natural'
  ) return 'sight';

  // Activity / leisure
  if (
    osmClass === 'leisure' ||
    (osmClass === 'amenity' && ['swimming_pool', 'gym', 'spa'].includes(osmType)) ||
    osmClass === 'sport'
  ) return 'activity';

  return 'sight';
}

// ---------------------------------------------------------------------------
// Currency guesser
// ---------------------------------------------------------------------------
function guessCurrency(countryCode: string | undefined): CurrencyCode {
  if (!countryCode) return 'USD';
  const map: Record<string, CurrencyCode> = {
    IN: 'INR', JP: 'JPY',
    AU: 'AUD', NZ: 'AUD',
    GB: 'GBP',
    AT: 'EUR', BE: 'EUR', DE: 'EUR', ES: 'EUR', FI: 'EUR',
    FR: 'EUR', GR: 'EUR', IE: 'EUR', IT: 'EUR', NL: 'EUR',
    PT: 'EUR',
  };
  return map[countryCode.toUpperCase()] ?? 'USD';
}

// ---------------------------------------------------------------------------
// Build a readable subtitle from Nominatim address object
// e.g. "Colaba, Mumbai, India"
// ---------------------------------------------------------------------------
function buildSubtitle(result: NominatimResult): string {
  const a = result.address ?? {};
  const parts: string[] = [];

  // Neighbourhood / suburb
  const local =
    a['neighbourhood'] ?? a['suburb'] ?? a['quarter'] ?? a['borough'] ?? '';
  if (local) parts.push(local);

  // City / town
  const city =
    a['city'] ?? a['town'] ?? a['village'] ?? a['municipality'] ?? '';
  if (city) parts.push(city);

  // State (skip for small countries)
  const state = a['state'] ?? a['province'] ?? a['region'] ?? '';
  if (state && state !== city) parts.push(state);

  // Country
  const country = a['country'] ?? '';
  if (country) parts.push(country);

  return parts.slice(0, 3).join(', ') || result.display_name.split(',').slice(1, 3).join(',').trim();
}

// ---------------------------------------------------------------------------
// Map one NominatimResult → SearchResult
// ---------------------------------------------------------------------------
function mapResult(result: NominatimResult): SearchResult {
  const lat = parseFloat(result.lat);
  const lng = parseFloat(result.lon);
  const name =
    result.name?.trim() ||
    result.display_name.split(',')[0]?.trim() ||
    'Unknown place';

  // Administrative / boundary → navigation-only result
  if (isAdministrative(result.class, result.type)) {
    const a = result.address ?? {};
    const countryPart = a['country'] ?? result.display_name.split(',').at(-1)?.trim() ?? '';
    const statePart = a['state'] ?? a['province'] ?? '';
    const descParts = [statePart, countryPart].filter(Boolean);
    return {
      kind: 'navigation',
      id: `osm-nav-${result.osm_type}-${result.osm_id}`,
      name,
      description: descParts.join(', ') || result.display_name,
      lat,
      lng,
      locationType: locationType(result.type),
    };
  }

  // Real venue → Place
  const countryCode = result.address?.['country_code']?.toUpperCase();
  const id = `osm-${result.osm_type}-${result.osm_id}`;
  const category = osmTypeToCategory(result.class, result.type);
  const subtitle = buildSubtitle(result);

  const place: Place = {
    id,
    name,
    category,
    lat,
    lng,
    // Description = OSM type label + location context
    description: subtitle || result.display_name,
    costEstimate: 0,
    currency: guessCurrency(countryCode),
    durationMin: defaultDuration(category),
  };

  return { kind: 'place', place, subtitle };
}

/** Sensible default visit duration by category. */
function defaultDuration(category: Category): number {
  const map: Record<Category, number> = {
    sight: 90,
    food: 60,
    stay: 0,
    transport: 15,
    activity: 120,
    shopping: 60,
  };
  return map[category];
}

// ---------------------------------------------------------------------------
// Public search — returns mixed NavigationResult | PlaceResult list
// ---------------------------------------------------------------------------
let lastRequestTime = 0;
const MIN_INTERVAL_MS = 1100;

async function rateLimitedFetch(url: string): Promise<Response> {
  const now = Date.now();
  const wait = MIN_INTERVAL_MS - (now - lastRequestTime);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastRequestTime = Date.now();
  return fetch(url);
}

export async function searchPlaces(
  query: string,
  options: SearchOptions = {},
): Promise<SearchResult[]> {
  const { limit = 8, countryCodes } = options;
  if (!query.trim()) return [];

  const params = new URLSearchParams({
    q: query,
    format: 'json',
    limit: String(limit),
    addressdetails: '1',
    extratags: '1',
  });
  if (countryCodes?.length) params.set('countrycodes', countryCodes.join(','));

  const url = `https://nominatim.openstreetmap.org/search?${params}`;
  const res = await rateLimitedFetch(url);
  if (!res.ok) throw new Error(`Nominatim ${res.status}`);

  const raw: NominatimResult[] = await res.json() as NominatimResult[];
  return raw.map(mapResult);
}

// ---------------------------------------------------------------------------
// Reverse geocode (unchanged public API)
// ---------------------------------------------------------------------------
export async function reverseGeocode(lat: number, lng: number): Promise<Place | null> {
  const params = new URLSearchParams({
    lat: String(lat), lon: String(lng),
    format: 'json', addressdetails: '1',
  });
  const res = await rateLimitedFetch(
    `https://nominatim.openstreetmap.org/reverse?${params}`,
  );
  if (!res.ok) return null;
  const raw: NominatimResult = await res.json() as NominatimResult;
  if (!raw?.lat) return null;
  const result = mapResult(raw);
  if (result.kind === 'place') return { ...result.place, id: createId('osm') };
  return null;
}
