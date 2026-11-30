import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { prepareDemoData } from '../local/store';

function useDemoReset(userId: string) {
  const { t } = useTranslation();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function reset() {
    setBusy(true);
    setError(null);
    try {
      await prepareDemoData(userId);
      setConfirming(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('demo.failed'));
    } finally {
      setBusy(false);
    }
  }

  return { confirming, setConfirming, busy, error, reset };
}

export function DemoBanner({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const { confirming, setConfirming, busy, error, reset } =
    useDemoReset(userId);

  return (
    <section
      role="status"
      aria-label={t('demo.label')}
      className="mb-3 flex shrink-0 flex-wrap items-center gap-3 rounded-xl border border-line bg-surface px-3 py-2 text-xs text-ink-soft"
    >
      <p>{t('demo.description')}</p>

      {confirming ? (
        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => void reset()}
            className="rounded-full bg-mark px-3 py-1 font-semibold text-mark-contrast disabled:opacity-50"
          >
            {t('demo.reset')}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => setConfirming(false)}
            className="rounded-full border border-line px-3 py-1 disabled:opacity-50"
          >
            {t('demo.cancel')}
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="ml-auto rounded-full border border-line px-3 py-1 transition-colors hover:border-ink-faint hover:text-ink"
        >
          {t('demo.resetData')}
        </button>
      )}

      {error ? (
        <p role="alert" className="w-full text-sm font-medium text-danger">
          {error}
        </p>
      ) : null}
    </section>
  );
}
