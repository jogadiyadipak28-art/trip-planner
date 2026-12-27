import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from '@/App';
import { applyThemeToDocument, useThemeStore } from '@/store/themeStore';
import '@/styles/theme.css';
import '@/styles/print.css';

applyThemeToDocument(useThemeStore.getState().mode);

useThemeStore.persist.onFinishHydration((state) => {
  applyThemeToDocument(state?.mode ?? 'system');
});

if (typeof window !== 'undefined') {
  window
    .matchMedia('(prefers-color-scheme: dark)')
    .addEventListener('change', () => {
      if (useThemeStore.getState().mode === 'system') {
        applyThemeToDocument('system');
      }
    });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
