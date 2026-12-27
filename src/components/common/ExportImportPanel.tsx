import { useRef, useState } from 'react';
import { downloadTextFile, parseTripJson, tripToJson } from '@/lib/exportImport';
import { tripToIcs, parseIcsEvents, icsEventsToStops } from '@/lib/ics';
import {
  buildSharePayload,
  buildShareUrl,
  encodeSharePayload,
  SHARE_SIZE_WARN,
} from '@/lib/share';
import { createEmptyDay, createEmptyTrip } from '@/lib/createTrip';
import { PLACES } from '@/data/places';
import { useTripStore } from '@/store/tripStore';
import type { Trip } from '@/types/trip';

type ImportMode = 'replace' | 'new';

interface ImportPreview {
  trip: Trip;
  source: 'json' | 'ics';
}

export function ExportImportPanel() {
  const trip = useTripStore((s) => s.trip);
  const customPlaces = useTripStore((s) => s.customPlaces);
  const replaceTrip = useTripStore((s) => s.replaceTrip);
  const upsertCustomPlaces = useTripStore((s) => s.upsertCustomPlaces);

  const [importPreview, setImportPreview] = useState<ImportPreview | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [importMode, setImportMode] = useState<ImportMode>('replace');
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const jsonInputRef = useRef<HTMLInputElement>(null);
  const icsInputRef = useRef<HTMLInputElement>(null);

  /* ---- Export ---- */
  const handleExportJson = () => {
    const json = tripToJson(trip);
    const slug =
      trip.name
        .replace(/\s+/g, '-')
        .replace(/[^\w-]/g, '')
        .slice(0, 40) || 'trip';
    downloadTextFile(`${slug}.json`, json, 'application/json');
  };

  const handleExportIcs = () => {
    const ics = tripToIcs(trip, customPlaces);
    const slug =
      trip.name
        .replace(/\s+/g, '-')
        .replace(/[^\w-]/g, '')
        .slice(0, 40) || 'trip';
    downloadTextFile(`${slug}.ics`, ics, 'text/calendar');
  };

  const handleGenerateShareLink = () => {
    const payload = buildSharePayload(trip, customPlaces);
    const encoded = encodeSharePayload(payload);
    const url = buildShareUrl(encoded);
    setShareUrl(url);
    setCopied(false);
  };

  const handleCopyShareLink = () => {
    if (!shareUrl) return;
    void navigator.clipboard.writeText(shareUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  /* ---- Import JSON ---- */
  const handleJsonFile = (file: File) => {
    setImportError(null);
    setImportPreview(null);
    const reader = new FileReader();
    reader.onload = (evt) => {
      const raw = evt.target?.result;
      if (typeof raw !== 'string') return;
      const result = parseTripJson(raw);
      if (!result.ok) {
        setImportError(result.error);
        return;
      }
      setImportPreview({ trip: result.trip, source: 'json' });
    };
    reader.readAsText(file);
  };

  /* ---- Import ICS ---- */
  const handleIcsFile = (file: File) => {
    setImportError(null);
    setImportPreview(null);
    const reader = new FileReader();
    reader.onload = (evt) => {
      const raw = evt.target?.result;
      if (typeof raw !== 'string') return;
      try {
        const events = parseIcsEvents(raw);
        if (events.length === 0) {
          setImportError('No VEVENT entries found in the ICS file.');
          return;
        }
        const knownPlaces = [...PLACES, ...customPlaces];
        const { placeIds, customPlaces: newCustomPlaces } = icsEventsToStops(
          events,
          knownPlaces,
        );
        upsertCustomPlaces(newCustomPlaces);

        const day = createEmptyDay(0);
        day.label = 'Imported day';
        day.stops = placeIds.map((id) => ({ placeId: id }));
        const importedTrip = createEmptyTrip({
          name: `Imported: ${file.name.replace(/\.ics$/i, '')}`,
          days: [day],
        });
        setImportPreview({ trip: importedTrip, source: 'ics' });
      } catch (err) {
        setImportError(
          err instanceof Error
            ? err.message
            : 'Failed to parse ICS file.',
        );
      }
    };
    reader.readAsText(file);
  };

  const handleConfirmImport = () => {
    if (!importPreview) return;
    replaceTrip(importPreview.trip);
    setImportPreview(null);
    setImportError(null);
  };

  const shareLen = shareUrl?.length ?? 0;
  const shareOversized = shareLen > SHARE_SIZE_WARN;

  return (
    <div className="space-y-6">
      <h3 className="font-display text-lg font-semibold">Export &amp; Import</h3>

      {/* Export */}
      <div className="space-y-3 rounded-xl border border-border bg-bg-elevated p-4">
        <h4 className="text-sm font-semibold">Export</h4>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportJson}
            className="rounded-lg border border-border bg-bg px-3 py-1.5 text-sm font-medium hover:bg-bg-muted"
          >
            Download JSON
          </button>
          <button
            type="button"
            onClick={handleExportIcs}
            className="rounded-lg border border-border bg-bg px-3 py-1.5 text-sm font-medium hover:bg-bg-muted"
          >
            Download ICS
          </button>
          <button
            type="button"
            onClick={handleGenerateShareLink}
            className="rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-accent-fg"
          >
            Generate share link
          </button>
        </div>

        {shareUrl ? (
          <div className="space-y-2 rounded-lg border border-border bg-bg p-3">
            {shareOversized && (
              <p className="text-xs text-warning">
                ⚠ URL is long ({shareLen.toLocaleString()} chars) — some apps
                may truncate it.
              </p>
            )}
            <div className="flex items-center gap-2">
              <input
                readOnly
                value={shareUrl}
                className="min-w-0 flex-1 rounded border border-border bg-bg-muted px-2 py-1 font-mono text-xs"
                onClick={(e) => (e.target as HTMLInputElement).select()}
                aria-label="Share URL"
              />
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="shrink-0 rounded-lg border border-border bg-bg px-3 py-1.5 text-xs font-medium hover:bg-bg-muted"
              >
                {copied ? '✓ Copied' : 'Copy'}
              </button>
            </div>
            <p className="text-xs text-fg-muted">
              {shareLen.toLocaleString()} chars — share for a read-only view.
            </p>
          </div>
        ) : null}
      </div>

      {/* Import */}
      <div className="space-y-3 rounded-xl border border-border bg-bg-elevated p-4">
        <h4 className="text-sm font-semibold">Import</h4>
        <p className="text-xs text-fg-muted">
          JSON import validates all fields with Zod. ICS import matches places
          by coordinates or name, creating custom entries for unknowns.
        </p>

        <div className="flex flex-wrap gap-2">
          <label className="cursor-pointer rounded-lg border border-border bg-bg px-3 py-1.5 text-sm font-medium hover:bg-bg-muted">
            Import JSON
            <input
              ref={jsonInputRef}
              type="file"
              accept=".json,application/json"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleJsonFile(file);
                e.target.value = '';
              }}
            />
          </label>
          <label className="cursor-pointer rounded-lg border border-border bg-bg px-3 py-1.5 text-sm font-medium hover:bg-bg-muted">
            Import ICS
            <input
              ref={icsInputRef}
              type="file"
              accept=".ics,text/calendar"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleIcsFile(file);
                e.target.value = '';
              }}
            />
          </label>
        </div>

        {importError ? (
          <div className="rounded-lg border border-danger/50 bg-danger/5 p-3">
            <p className="text-sm font-semibold text-danger">Import failed</p>
            <pre className="mt-1 whitespace-pre-wrap text-xs text-fg-muted">
              {importError}
            </pre>
          </div>
        ) : null}

        {importPreview ? (
          <div className="space-y-3 rounded-lg border border-border bg-bg p-3">
            <p className="text-sm font-semibold">
              Preview:{' '}
              <span className="font-normal text-fg">
                {importPreview.trip.name}
              </span>
            </p>
            <ul className="text-xs text-fg-muted">
              <li>
                {importPreview.trip.days.length} day(s),{' '}
                {importPreview.trip.days.reduce(
                  (n, d) => n + d.stops.length,
                  0,
                )}{' '}
                total stops
              </li>
              <li>
                {importPreview.trip.savedPlaceIds.length} saved places
              </li>
              <li>{importPreview.trip.expenses.length} expenses</li>
              <li>
                {importPreview.trip.checklist.length} checklist root items
              </li>
              <li>Source: {importPreview.source.toUpperCase()}</li>
            </ul>

            <fieldset className="flex flex-wrap gap-3">
              <legend className="mb-1 text-xs text-fg-muted">
                Import as:
              </legend>
              <label className="inline-flex items-center gap-1.5 text-sm">
                <input
                  type="radio"
                  name="importMode"
                  value="replace"
                  checked={importMode === 'replace'}
                  onChange={() => setImportMode('replace')}
                />
                Replace current trip
              </label>
              <label className="inline-flex items-center gap-1.5 text-sm">
                <input
                  type="radio"
                  name="importMode"
                  value="new"
                  checked={importMode === 'new'}
                  onChange={() => setImportMode('new')}
                />
                Save as new
              </label>
            </fieldset>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleConfirmImport}
                className="rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-accent-fg"
              >
                Confirm import
              </button>
              <button
                type="button"
                onClick={() => {
                  setImportPreview(null);
                  setImportError(null);
                }}
                className="rounded-lg border border-border bg-bg px-3 py-1.5 text-sm font-medium hover:bg-bg-muted"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
