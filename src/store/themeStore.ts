import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ThemeMode = 'light' | 'dark' | 'system';

interface ThemeState {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  cycleMode: () => void;
}

function resolveSystemTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

export function resolveTheme(mode: ThemeMode): 'light' | 'dark' {
  return mode === 'system' ? resolveSystemTheme() : mode;
}

export function applyThemeToDocument(mode: ThemeMode): void {
  if (typeof document === 'undefined') return;
  const resolved = resolveTheme(mode);
  document.documentElement.dataset.theme = resolved;
  document.documentElement.style.colorScheme = resolved;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      mode: 'system',
      setMode: (mode) => {
        applyThemeToDocument(mode);
        set({ mode });
      },
      cycleMode: () => {
        const order: ThemeMode[] = ['system', 'light', 'dark'];
        const current = get().mode;
        const next = order[(order.indexOf(current) + 1) % order.length] ?? 'system';
        applyThemeToDocument(next);
        set({ mode: next });
      },
    }),
    {
      name: 'trip-planner-theme',
      onRehydrateStorage: () => (state) => {
        applyThemeToDocument(state?.mode ?? 'system');
      },
    },
  ),
);
