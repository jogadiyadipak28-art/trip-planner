/**
 * Wikipedia Geosearch — finds notable places near any coordinate worldwide.
 *
 * Uses two free Wikipedia/Wikidata APIs:
 *   1. Wikipedia Geosearch API  → nearby article titles + coords
 *   2. Wikipedia Page Summary API (REST) → description + thumbnail
 *
 * Zero API key. CORS-friendly. Works for every city on Earth.
 */
import type { Category, CurrencyCode, Place } from '@/types/trip';

// ─────────────────────────────────────────────────────────────────────────────
// Wikipedia Geosearch types
// ─────────────────────────────────────────────────────────────────────────────
interface GeoSearchPage {
  pageid: number;
  title: string;
  lat: number;
  lon: number;
  dist: number;        // metres from centre
  primary?: string;
}

interface GeoSearchResponse {
  query: {
    geosearch: GeoSearchPage[];
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Wikipedia Page Summary (REST v1)
// ─────────────────────────────────────────────────────────────────────────────
interface PageSummary {
  title: string;
  description?: string;    // short Wikidata description, e.g. "temple in Surat"
  extract?: string;        // first paragraph
  coordinates?: { lat: number; lon: number };
  content_urls?: { desktop: { page: string } };
}

// ─────────────────────────────────────────────────────────────────────────────
// Category inference from Wikidata description + title keywords
// ─────────────────────────────────────────────────────────────────────────────
const FOOD_KW = /restaurant|cafe|café|eatery|food|cuisine|bakery|bar |pub |dhaba|biryani|chai/i;
const STAY_KW = /hotel|hostel|inn |resort|lodge|guesthouse|guest house|accommodation/i;
const TRANSPORT_KW = /station|airport|terminal|railway|metro|port |harbor|harbour|bus stand/i;
const SHOPPING_KW = /market|bazaar|mall|shopping|store|shop |bazar/i;
const ACTIVITY_KW = /beach|park|garden|nature|wildlife|sport|stadium|amusement|adventure|zoo|aquarium|waterpark/i;
const SIGHT_KW = /temple|mosque|church|cathedral|fort|palace|monument|museum|gallery|heritage|historical|landmark|tower|bridge|dam|lake|waterfall|mountain|hill|archaeological|ruins|shrine|mandir|masjid|gurudwara/i;

function inferCategory(title: string, description: string): Category {
  const text = `${title} ${description}`.toLowerCase();

  if (FOOD_KW.test(text)) return 'food';
  if (STAY_KW.test(text)) return 'stay';
  if (TRANSPORT_KW.test(text)) return 'transport';
  if (SHOPPING_KW.test(text)) return 'shopping';
  if (ACTIVITY_KW.test(text)) return 'activity';
  if (SIGHT_KW.test(text)) return 'sight';

  // Default for Wikipedia articles is "sight" — if it has a Wikipedia page it's notable
  return 'sight';
}

// ─────────────────────────────────────────────────────────────────────────────
// Duration heuristics
// ─────────────────────────────────────────────────────────────────────────────
function defaultDuration(cat: Category): number {
  return { sight: 90, food: 60, stay: 0, transport: 15, activity: 120, shopping: 60 }[cat];
}

// ─────────────────────────────────────────────────────────────────────────────
// Currency from country hint in description
// ─────────────────────────────────────────────────────────────────────────────
const COUNTRY_CURRENCY: Record<string, CurrencyCode> = {
  india: 'INR', indian: 'INR',
  japan: 'JPY', japanese: 'JPY',
  australia: 'AUD', australian: 'AUD',
  'united kingdom': 'GBP', england: 'GBP', british: 'GBP',
  germany: 'EUR', france: 'EUR', spain: 'EUR', italy: 'EUR',
  portugal: 'EUR', netherlands: 'EUR', greece: 'EUR',
  austria: 'EUR', belgium: 'EUR', ireland: 'EUR',
};

function guessCurrencyFromText(text: string): CurrencyCode {
  const lower = text.toLowerCase();
  for (const [keyword, currency] of Object.entries(COUNTRY_CURRENCY)) {
    if (lower.includes(keyword)) return currency;
  }
  return 'USD';
}

// ─────────────────────────────────────────────────────────────────────────────
// Step 1: Geosearch — returns nearby article titles + coords
// ─────────────────────────────────────────────────────────────────────────────
async function geoSearch(
  lat: number,
  lng: number,
  radiusMeters: number,
  limit: number,
): Promise<GeoSearchPage[]> {
  const params = new URLSearchParams({
    action: 'query',
    list: 'geosearch',
    gscoord: `${lat}|${lng}`,
    gsradius: String(Math.min(radiusMeters, 10000)), // API max 10000m
    gslimit: String(limit),
    gsprop: 'type|name|dim',
    format: 'json',
    origin: '*',
  });

  const res = await fetch(
    `https://en.wikipedia.org/w/api.php?${params}`,
  );
  if (!res.ok) throw new Error(`Wikipedia geosearch failed: ${res.status}`);
  const data: GeoSearchResponse = await res.json() as GeoSearchResponse;
  return data.query?.geosearch ?? [];
}

// ─────────────────────────────────────────────────────────────────────────────
// Step 2: Page summary — rich description for one article
// ─────────────────────────────────────────────────────────────────────────────
async function getPageSummary(title: string): Promise<PageSummary | null> {
  try {
    const encoded = encodeURIComponent(title.replace(/ /g, '_'));
    const res = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encoded}`,
      { headers: { 'Api-User-Agent': 'TripPlannerApp/1.0' } },
    );
    if (!res.ok) return null;
    return await res.json() as PageSummary;
  } catch {
    return null;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Public API
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Find notable places near a coordinate using Wikipedia Geosearch.
 * Fast: geosearch is one request. Summaries fetched in parallel (up to 5 at once).
 */
export async function fetchWikiPlaces(
  lat: number,
  lng: number,
  radiusMeters = 10000,
  limit = 30,
): Promise<Place[]> {
  // Step 1: get nearby article titles
  const pages = await geoSearch(lat, lng, radiusMeters, Math.min(limit * 2, 50));

  if (pages.length === 0) return [];

  // Step 2: fetch summaries in batches of 5 (Wikipedia REST is generous but polite)
  const BATCH = 5;
  const places: Place[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < pages.length && places.length < limit; i += BATCH) {
    const batch = pages.slice(i, i + BATCH);
    const summaries = await Promise.all(
      batch.map((p) => getPageSummary(p.title)),
    );

    for (let j = 0; j < batch.length; j++) {
      const page = batch[j]!;
      const summary = summaries[j];

      // Use geosearch coords (more reliable than summary coords)
      const placeLat = page.lat;
      const placeLng = page.lon;

      // Skip duplicates
      const id = `wiki-${page.pageid}`;
      if (seen.has(id)) continue;
      seen.add(id);

      // Skip if coords are invalid
      if (!placeLat || !placeLng) continue;

      const description =
        summary?.description ??
        summary?.extract?.split('.')[0] ??
        `Notable landmark near ${lat.toFixed(2)}, ${lng.toFixed(2)}`;

      const shortDescription =
        summary?.description
          ? `${summary.description}${summary.extract ? ` — ${summary.extract.split('.')[0]}.` : ''}`
          : summary?.extract?.split('.').slice(0, 2).join('.').slice(0, 180) ?? description;

      const category = inferCategory(page.title, description);
      const currency = guessCurrencyFromText(
        `${page.title} ${description} ${summary?.extract ?? ''}`,
      );

      places.push({
        id,
        name: page.title,
        category,
        lat: placeLat,
        lng: placeLng,
        description: shortDescription.length > 200
          ? shortDescription.slice(0, 197) + '…'
          : shortDescription,
        costEstimate: 0,
        currency,
        durationMin: defaultDuration(category),
      });
    }
  }

  return places;
}

// ─────────────────────────────────────────────────────────────────────────────
// Search Wikipedia by title (for the search bar "notable places" fallback)
// ─────────────────────────────────────────────────────────────────────────────
interface WikiSearchResult {
  pageid: number;
  title: string;
  snippet: string;
  lat?: number;
  lng?: number;
}

export async function searchWikipedia(query: string): Promise<WikiSearchResult[]> {
  const params = new URLSearchParams({
    action: 'query',
    list: 'search',
    srsearch: query,
    srlimit: '8',
    srprop: 'snippet',
    format: 'json',
    origin: '*',
  });
  const res = await fetch(`https://en.wikipedia.org/w/api.php?${params}`);
  if (!res.ok) return [];
  const data = await res.json() as { query: { search: Array<{ pageid: number; title: string; snippet: string }> } };
  return (data.query?.search ?? []).map((r) => ({
    pageid: r.pageid,
    title: r.title,
    snippet: r.snippet.replace(/<[^>]+>/g, ''), // strip HTML
  }));
}
