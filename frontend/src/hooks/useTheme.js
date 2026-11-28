import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'ben-younes.theme';
const DARK_QUERY = '(prefers-color-scheme: dark)';

const readStoredTheme = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === 'dark' || stored === 'light' ? stored : null;
  } catch {
    return null;
  }
};

const systemTheme = () => (window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light');

/**
 * Light/dark theme state. Follows the operating system until the user picks a
 * theme, then remembers that choice. The same value is applied before first
 * paint by the inline script in index.html.
 */
export function useTheme() {
  const [theme, setTheme] = useState(() => readStoredTheme() ?? systemTheme());

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  // Keep following the system setting until a choice has been stored.
  useEffect(() => {
    if (readStoredTheme()) return undefined;

    const media = window.matchMedia(DARK_QUERY);
    const handleChange = (event) => setTheme(event.matches ? 'dark' : 'light');

    media.addEventListener('change', handleChange);
    return () => media.removeEventListener('change', handleChange);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((current) => {
      const next = current === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Storage blocked — the choice simply lasts for this page visit.
      }
      return next;
    });
  }, []);

  return { theme, toggleTheme };
}
