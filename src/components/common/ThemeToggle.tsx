import { resolveTheme, useThemeStore } from '@/store/themeStore';

const LABELS = {
  system: 'System theme',
  light: 'Light theme',
  dark: 'Dark theme',
} as const;

export function ThemeToggle() {
  const mode = useThemeStore((s) => s.mode);
  const cycleMode = useThemeStore((s) => s.cycleMode);
  const resolved = resolveTheme(mode);

  return (
    <button
      type="button"
      onClick={cycleMode}
      className="inline-flex items-center gap-2 rounded-lg border border-border bg-bg-elevated px-3 py-1.5 text-sm font-medium text-fg transition hover:bg-bg-muted"
      aria-label={`Theme: ${LABELS[mode]}. Click to cycle.`}
      title={LABELS[mode]}
    >
      <span aria-hidden="true">{resolved === 'dark' ? '☾' : '☀'}</span>
      <span className="capitalize">{mode}</span>
    </button>
  );
}
