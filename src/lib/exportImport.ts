import { TripSchema } from '@/lib/schema';
import type { Trip } from '@/types/trip';

export function tripToJson(trip: Trip): string {
  return `${JSON.stringify(trip, null, 2)}\n`;
}

export function parseTripJson(raw: string):
  | { ok: true; trip: Trip }
  | { ok: false; error: string } {
  try {
    const parsed: unknown = JSON.parse(raw);
    const result = TripSchema.safeParse(parsed);
    if (!result.success) {
      return {
        ok: false,
        error: result.error.issues
          .map((issue) => `${issue.path.join('.') || 'root'}: ${issue.message}`)
          .join('\n'),
      };
    }
    return { ok: true, trip: result.data as Trip };
  } catch {
    return { ok: false, error: 'File is not valid JSON.' };
  }
}

export function downloadTextFile(
  filename: string,
  content: string,
  mime = 'application/json',
): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
