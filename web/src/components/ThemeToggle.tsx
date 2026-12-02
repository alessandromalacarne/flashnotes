import { useState } from 'react';
import { applyTheme, readTheme } from '../theme';

export function ThemeToggle() {
  const [dark, setDark] = useState(() => readTheme() === 'dark');

  return (
    <button
      type="button"
      aria-pressed={dark}
      onClick={() => {
        setDark((value) => {
          const next = !value;
          applyTheme(next ? 'dark' : 'light');
          return next;
        });
      }}
      className="block w-full rounded-lg px-2 py-1.5 text-left text-ink-soft transition-colors hover:bg-paper hover:text-ink"
    >
      dark theme
    </button>
  );
}
