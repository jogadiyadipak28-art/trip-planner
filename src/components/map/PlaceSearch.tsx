import { useCallback, useEffect, useRef, useState } from 'react';
import { searchPlaces } from '@/lib/nominatim';
import type { NavigationResult, PlaceResult, SearchResult } from '@/lib/nominatim';
import { CATEGORY_COLORS, CATEGORY_LABELS } from '@/types/trip';
import type { Place } from '@/types/trip';

export interface PlaceSearchCallbacks {
  /** User picked a real venue — add it to the map and open its popover. */
  onPlaceSelected: (place: Place) => void;
  /** User picked a city / area — just fly the map there, no popover. */
  onNavigate: (lat: number, lng: number, name: string) => void;
}

type SearchState = 'idle' | 'loading' | 'done' | 'error';
const DEBOUNCE_MS = 500;

export function PlaceSearch({ onPlaceSelected, onNavigate }: PlaceSearchCallbacks) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [state, setState] = useState<SearchState>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(-1); // highlighted index

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // ── Debounced search ──────────────────────────────────────────────────────
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]); setState('idle'); setOpen(false);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      setState('loading'); setOpen(true);
      try {
        const found = await searchPlaces(trimmed, { limit: 8 });
        setResults(found); setState('done'); setHi(-1);
      } catch {
        setState('error');
        setErrorMsg('Search failed — check your connection.');
        setResults([]);
      }
    }, DEBOUNCE_MS);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query]);

  // ── Close on outside click ────────────────────────────────────────────────
  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node))
        setOpen(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  // ── Select ────────────────────────────────────────────────────────────────
  const handleSelect = useCallback((result: SearchResult) => {
    if (result.kind === 'navigation') {
      setQuery(result.name);
      setOpen(false); setResults([]); setState('idle');
      onNavigate(result.lat, result.lng, result.name);
    } else {
      setQuery(result.place.name);
      setOpen(false); setResults([]); setState('idle');
      onPlaceSelected(result.place);
    }
  }, [onNavigate, onPlaceSelected]);

  // ── Keyboard nav ──────────────────────────────────────────────────────────
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setHi(i => Math.min(i + 1, results.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHi(i => Math.max(i - 1, 0)); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      const t = results[hi] ?? results[0];
      if (t) handleSelect(t);
    } else if (e.key === 'Escape') { setOpen(false); inputRef.current?.blur(); }
  };

  useEffect(() => {
    if (hi < 0 || !listRef.current) return;
    (listRef.current.children[hi] as HTMLElement | undefined)?.scrollIntoView({ block: 'nearest' });
  }, [hi]);

  const showDropdown = open && (state === 'loading' || state === 'done' || state === 'error');

  return (
    <div ref={containerRef} className="relative w-full" role="combobox" aria-expanded={showDropdown} aria-haspopup="listbox">
      {/* Input */}
      <div className="relative">
        <svg className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-fg-muted"
          viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} aria-hidden>
          <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
        </svg>
        <input
          ref={inputRef} type="search" value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => results.length > 0 && setOpen(true)}
          placeholder="Search any city or place…"
          aria-label="Search for places worldwide"
          aria-autocomplete="list" aria-controls="place-search-results"
          autoComplete="off" spellCheck={false}
          className={[
            'w-full rounded-lg border bg-bg py-1.5 pl-8 pr-8 text-sm text-fg',
            'placeholder:text-fg-muted focus:outline-none focus:ring-2 focus:ring-ring transition-colors',
            state === 'loading' ? 'border-accent' : 'border-border hover:border-accent/60',
          ].join(' ')}
        />
        <span className="absolute right-2.5 top-1/2 -translate-y-1/2">
          {state === 'loading' ? (
            <svg className="h-3.5 w-3.5 animate-spin text-accent" viewBox="0 0 24 24" fill="none" aria-label="Searching…">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="31.4 62.8" strokeLinecap="round" />
            </svg>
          ) : query.length > 0 ? (
            <button type="button" onClick={() => { setQuery(''); setResults([]); setState('idle'); setOpen(false); inputRef.current?.focus(); }}
              className="text-fg-muted hover:text-fg" aria-label="Clear search">
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2.2} aria-hidden>
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          ) : null}
        </span>
      </div>

      {/* Dropdown */}
      {showDropdown && (
        <ul id="place-search-results" ref={listRef} role="listbox" aria-label="Search results"
          className="absolute left-0 right-0 top-full z-[1000] mt-1 max-h-80 overflow-y-auto rounded-xl border border-border bg-bg-elevated shadow-lg">

          {state === 'loading' && (
            <li className="flex items-center gap-2 px-3 py-3 text-sm text-fg-muted">
              <svg className="h-4 w-4 animate-spin text-accent" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="31.4 62.8" strokeLinecap="round" />
              </svg>
              Searching…
            </li>
          )}

          {state === 'error' && (
            <li className="px-3 py-3 text-sm text-danger" role="alert">{errorMsg}</li>
          )}

          {state === 'done' && results.length === 0 && (
            <li className="px-3 py-3 text-sm text-fg-muted">
              No results for "<strong className="text-fg">{query}</strong>"
            </li>
          )}

          {state === 'done' && results.map((result, i) => {
            const isHi = i === hi;
            const baseClass = [
              'flex cursor-pointer items-start gap-3 px-3 py-2.5 transition-colors',
              i < results.length - 1 ? 'border-b border-border/60' : '',
              isHi ? 'bg-bg-muted' : 'hover:bg-bg-muted',
            ].join(' ');

            if (result.kind === 'navigation') {
              return (
                <NavigationRow
                  key={result.id}
                  result={result}
                  isHighlighted={isHi}
                  className={baseClass}
                  onClick={() => handleSelect(result)}
                  onMouseEnter={() => setHi(i)}
                />
              );
            }
            return (
              <PlaceRow
                key={result.place.id}
                result={result}
                isHighlighted={isHi}
                className={baseClass}
                onClick={() => handleSelect(result)}
                onMouseEnter={() => setHi(i)}
              />
            );
          })}
        </ul>
      )}
    </div>
  );
}

// ── Sub-row components ────────────────────────────────────────────────────────

function NavigationRow({ result, className, onClick, onMouseEnter }: {
  result: NavigationResult;
  isHighlighted: boolean;
  className: string;
  onClick: () => void;
  onMouseEnter: () => void;
}) {
  return (
    <li role="option" className={className} onClick={onClick} onMouseEnter={onMouseEnter}>
      {/* Map pin icon */}
      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-bg-muted text-fg-muted">
        <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
          <path d="M12 2C8.1 2 5 5.1 5 9c0 5.2 7 13 7 13s7-7.8 7-13c0-3.9-3.1-7-7-7z" />
          <circle cx="12" cy="9" r="2.5" />
        </svg>
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-fg">{result.name}</p>
        <p className="truncate text-xs text-fg-muted">{result.description}</p>
      </div>
      {/* Location type pill */}
      <span className="shrink-0 rounded-full bg-bg-muted px-1.5 py-0.5 text-[10px] font-medium text-fg-muted">
        {result.locationType}
      </span>
    </li>
  );
}

function PlaceRow({ result, className, onClick, onMouseEnter }: {
  result: PlaceResult;
  isHighlighted: boolean;
  className: string;
  onClick: () => void;
  onMouseEnter: () => void;
}) {
  const { place, subtitle } = result;
  const color = CATEGORY_COLORS[place.category];
  const label = CATEGORY_LABELS[place.category];
  return (
    <li role="option" className={className} onClick={onClick} onMouseEnter={onMouseEnter}>
      {/* Category color dot */}
      <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: color }} aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-fg">{place.name}</p>
        <p className="truncate text-xs text-fg-muted">{subtitle}</p>
      </div>
      {/* Category badge */}
      <span className="shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white"
        style={{ background: color }}>
        {label}
      </span>
    </li>
  );
}
