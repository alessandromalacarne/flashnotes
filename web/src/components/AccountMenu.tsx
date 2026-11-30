import { useEffect, useRef, useState } from 'react';
import type { User } from '../api';
import { ThemeToggle } from './ThemeToggle';

interface AccountMenuProps {
  user: User;
  onSignOut(): void | Promise<void>;
}

export function AccountMenu({ user, onSignOut }: AccountMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function closeOnOutsideClick(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="text-ink-faint transition-colors hover:text-ink"
      >
        account
      </button>
      {open ? (
        <div
          role="menu"
          aria-label="Account"
          className="animate-fade-in absolute top-full right-0 z-10 mt-1 min-w-44 rounded-xl border border-line bg-surface p-1 text-sm shadow-sheet"
        >
          <div className="max-w-56 truncate px-2 py-1.5 text-xs text-ink-faint">
            {user.email}
          </div>
          <ThemeToggle />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              void onSignOut();
            }}
            className="block w-full rounded-lg px-2 py-1.5 text-left text-ink-soft transition-colors hover:bg-paper hover:text-ink"
          >
            sign out
          </button>
        </div>
      ) : null}
    </div>
  );
}
