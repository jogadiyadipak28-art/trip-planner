/**
 * Overpass API client — fetches real POI data around a coordinate.
 * No API key needed. Single request returns all venue types at once.
 * Public endpoint: https://overpass-api.de/api/interpreter
 */
import type { Category, CurrencyCode, Place } from '@/types/trip';

// ─── Types ───────────────────────────────────────────────────────────────────

interface OverpassElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;      // present on nodes
  lon?: number;
  center?: { lat: number; lon: number }; // present on ways/relations
  tags?: Record<string, string>;
}

interface OverpassResponse {
  elements: OverpassElement[];
}

// ─── OSM tag → Category ───────────────────────────────────────────────────────

function tagsToCategory(tags: Record<string, string>): Category | null {
  const amenity = tags['amenity'] ?? '';
  const tourism = tags['tourism'] ?? '';
  const historic = tags['historic'] ?? '';
  const leisure = tags['leisure'] ?? '';
  const shop = tags['shop'] ?? '';
  const railway = tags['railway'] ?? '';
  const aeroway = tags['aeroway'] ?? '';
  const natural = tags['natural'] ?? '';

  // Must have a name to be useful
  if (!tags['name']) return null;

  if (['restaurant','cafe','bar','fast_food','food_court','pub','biergarten','bakery','ice_cream'].includes(amenity))
    return 'food';

  if (['hotel','motel','hostel','guest_house','apartment','resort','chalet'].includes(tourism))
    return 'stay';

  if (['station','halt'].includes(railway) || aeroway === 'aerodrome' || amenity === 'bus_station')
    return 'transport';

  if (shop || amenity === 'marketplace')
    return 'shopping';

  if (
    ['attraction','museum','gallery','viewpoint','artwork','theme_park','zoo','aquarium','monument'].includes(tourism) ||
    historic ||
    ['place_of_worship','theatre','cinema','library','arts_centre','museum','community_centre'].includes(amenity) ||
    ['park','garden','nature_reserve','stadium','beach_resort'].includes(leisure) ||
    ['peak','beach','waterfall','spring','cave_entrance'].includes(natural)
  ) return 'sight';

  if (['sports_centre','fitness_centre','swimming_pool','spa'].includes(leisure) ||
      ['swimming_pool','gym','spa'].includes(amenity) ||
      tags['sport'])
    return 'activity';

  // Generic tourism / leisure fallback
  if (tourism || leisure || historic || natural) return 'sight';

  return null; // skip unrecognised tags
}

// ─── Default durations ────────────────────────────────────────────────────────

function defaultDuration(cat: Category): number {
  return { sight: 90, food: 60, stay: 0, transport: 15, activity: 120, shopping: 60 }[cat];
}

// ─── Currency from country code ───────────────────────────────────────────────

function currencyFromTags(tags: Record<string, string>): CurrencyCode {
  // Some OSM nodes have addr:country
  const cc = (tags['addr:country'] ?? '').toUpperCase();
  const map: Record<string, CurrencyCode> = {
    IN: 'INR', JP: 'JPY', AU: 'AUD', NZ: 'AUD', GB: 'GBP',
    AT: 'EUR', BE: 'EUR', DE: 'EUR', ES: 'EUR', FI: 'EUR',
    FR: 'EUR', GR: 'EUR', IE: 'EUR', IT: 'EUR', NL: 'EUR', PT: 'EUR',
  };
  return map[cc] ?? 'USD';
}

// ─── Build description from OSM tags ─────────────────────────────────────────

function buildDescription(tags: Record<string, string>): string {
  const parts: string[] = [];

  // Type label
  const typeLabel =
    tags['tourism'] ?? tags['amenity'] ?? tags['historic'] ??
    tags['leisure'] ?? tags['natural'] ?? tags['shop'] ?? '';
  if (typeLabel) parts.push(typeLabel.replace(/_/g, ' '));

  // Address
  const street = [tags['addr:housenumber'], tags['addr:street']].filter(Boolean).join(' ');
  const city = tags['addr:city'] ?? tags['addr:suburb'] ?? '';
  if (street) parts.push(street);
  if (city) parts.push(city);

  // Wikipedia / description
  const desc = tags['description'] ?? tags['note'] ?? '';
  if (desc && desc.length < 120) parts.push(desc);

  return parts.join(' · ') || 'Imported from OpenStreetMap';
}

// ─── Element → Place ─────────────────────────────────────────────────────────

function elementToPlace(el: OverpassElement): Place | null {
  const tags = el.tags ?? {};
  const name = tags['name']?.trim();
  if (!name) return null;

  const lat = el.lat ?? el.center?.lat;
  const lng = el.lon ?? el.center?.lon;
  if (lat === undefined || lng === undefined) return null;
  if (Math.abs(lat) < 0.001 && Math.abs(lng) < 0.001) return null; // null island guard

  const category = tagsToCategory(tags);
  if (!category) return null;

  return {
    id: `osm-${el.type}-${el.id}`,
    name,
    category,
    lat,
    lng,
    description: buildDescription(tags),
    costEstimate: 0,
    currency: currencyFromTags(tags),
    durationMin: defaultDuration(category),
  };
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Fetch up to `limit` interesting POIs within `radiusMeters` of a point.
 * Returns them sorted by OSM importance (nodes before ways/relations).
 */
export async function fetchNearbyPlaces(
  lat: number,
  lng: number,
  radiusMeters = 5000,
  limit = 40,
): Promise<Place[]> {
  // Overpass QL — fetch nodes, ways and relations that are tourist/amenity/etc.
  // around(radius, lat, lng) scans a circle of the given radius.
  const r = radiusMeters;
  const query = `
[out:json][timeout:25];
(
  node["tourism"](around:${r},${lat},${lng});
  node["historic"](around:${r},${lat},${lng});
  node["amenity"~"^(restaurant|cafe|bar|fast_food|pub|museum|theatre|cinema|place_of_worship|bus_station)$"](around:${r},${lat},${lng});
  node["leisure"~"^(park|garden|stadium|nature_reserve|beach_resort)$"](around:${r},${lat},${lng});
  node["natural"~"^(peak|beach|waterfall|spring)$"](around:${r},${lat},${lng});
  node["shop"~"^(mall|department_store|market|supermarket)$"](around:${r},${lat},${lng});
  node["railway"="station"](around:${r},${lat},${lng});
  node["aeroway"="aerodrome"](around:${r},${lat},${lng});
  way["tourism"](around:${r},${lat},${lng});
  way["historic"](around:${r},${lat},${lng});
  way["leisure"~"^(park|garden|stadium|nature_reserve)$"](around:${r},${lat},${lng});
);
out center ${limit * 3};
  `.trim();

  const res = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `data=${encodeURIComponent(query)}`,
  });

  if (!res.ok) throw new Error(`Overpass API error: ${res.status}`);

  const data: OverpassResponse = await res.json() as OverpassResponse;

  const places: Place[] = [];
  const seen = new Set<string>();

  for (const el of data.elements) {
    const place = elementToPlace(el);
    if (!place) continue;
    if (seen.has(place.id)) continue;
    seen.add(place.id);
    places.push(place);
    if (places.length >= limit) break;
  }

  return places;
}
