import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { User } from '../api';
import { ThemeToggle } from './ThemeToggle';

const confirmClass =
  'rounded-full bg-danger-tint px-2 py-1 text-xs font-medium text-danger transition-[filter] hover:brightness-95';
const cancelClass = 'text-xs text-ink-faint transition-colors hover:text-ink';

interface AccountMenuProps {
  user: User;
  onSignOut(): void | Promise<void>;
  onDeleteAccount(): void | Promise<void>;
}

// Owns the two-step confirm for account deletion: the menu item swaps to a
// confirm/cancel pair, and a failed delete keeps the menu open with an alert.
function DeleteAccountItem({
  onDeleteAccount,
  onDeleted,
}: {
  onDeleteAccount(): void | Promise<void>;
  onDeleted(): void;
}) {
  const { t } = useTranslation();
  const [confirming, setConfirming] = useState(false);
  const [failed, setFailed] = useState(false);

  async function handleDelete() {
    try {
      await onDeleteAccount();
      onDeleted();
    } catch {
      setFailed(true);
      setConfirming(false);
    }
  }

  const alert = failed ? (
    <p role="alert" className="px-2 py-1 text-xs text-danger">
      {t('account.deleteFailed')}
    </p>
  ) : null;

  if (!confirming) {
    return (
      <>
        <button
          type="button"
          role="menuitem"
          onClick={() => setConfirming(true)}
          className="block w-full rounded-lg px-2 py-1.5 text-left text-ink-soft transition-colors hover:bg-paper hover:text-danger"
        >
          {t('account.delete')}
        </button>
        {alert}
      </>
    );
  }

  return (
    <>
      <ConfirmDeletePair
        onDelete={() => void handleDelete()}
        onCancel={() => setConfirming(false)}
      />
      {alert}
    </>
  );
}

function ConfirmDeletePair({
  onDelete,
  onCancel,
}: {
  onDelete(): void;
  onCancel(): void;
}) {
  const { t } = useTranslation();

  return (
    <div className="flex items-center justify-between gap-2 px-1 py-1">
      <button type="button" onClick={onDelete} className={confirmClass}>
        {t('account.confirmDelete')}
      </button>
      <button type="button" onClick={onCancel} className={cancelClass}>
        {t('account.cancel')}
      </button>
    </div>
  );
}

// Closes the menu on Escape or on a click outside `ref` while it is open.
function useDismissedByOutsideClickOrEscape(
  ref: React.RefObject<HTMLDivElement | null>,
  open: boolean,
  onClose: () => void,
) {
  useEffect(() => {
    if (!open) return;
    function closeOnOutsideClick(event: MouseEvent) {
      if (!ref.current?.contains(event.target as Node)) onClose();
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    document.addEventListener('mousedown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [ref, open, onClose]);
}

export function AccountMenu({
  user,
  onSignOut,
  onDeleteAccount,
}: AccountMenuProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useDismissedByOutsideClickOrEscape(rootRef, open, () => setOpen(false));

  function toggle() {
    setOpen((value) => !value);
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggle}
        className="text-ink-faint transition-colors hover:text-ink"
      >
        {t('nav.account')}
      </button>
      {open ? (
        <div
          role="menu"
          aria-label={t('nav.account')}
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
              toggle();
              void onSignOut();
            }}
            className="block w-full rounded-lg px-2 py-1.5 text-left text-ink-soft transition-colors hover:bg-paper hover:text-ink"
          >
            {t('nav.signOut')}
          </button>
          {!user.isDemo ? (
            <DeleteAccountItem
              onDeleteAccount={onDeleteAccount}
              onDeleted={toggle}
            />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
