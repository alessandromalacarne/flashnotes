import { MAX_NOTE_LENGTH, parseNote } from '@flashnotes/core';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isSubmitShortcut, usesTouchPointer } from '../shortcuts';

interface ComposerProps {
  onSubmit: (content: string) => Promise<void>;
}

function useComposer(onSubmit: (content: string) => Promise<void>) {
  const { t } = useTranslation();
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const savedTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(savedTimer.current), []);

  function change(next: string) {
    setValue(next);
    if (error) {
      setError(null);
    }
  }

  async function submit() {
    const content = value.trim();
    if (content.length === 0) {
      setError(t('composer.writeSomething'));
      return;
    }
    const parsed = parseNote(content);
    if (!parsed.ok) {
      setError(parsed.message);
      return;
    }

    setError(null);
    setBusy(true);
    try {
      await onSubmit(content);
      setValue('');
      setSaved(true);
      window.clearTimeout(savedTimer.current);
      savedTimer.current = window.setTimeout(() => setSaved(false), 1600);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : t('composer.couldNotSend'),
      );
    } finally {
      setBusy(false);
    }
  }

  return { value, error, saved, busy, change, submit };
}

interface ComposerFooterProps {
  error: string | null;
  saved: boolean;
  busy: boolean;
}

function ComposerFooter({ error, saved, busy }: ComposerFooterProps) {
  const { t } = useTranslation();

  return (
    <div className="flex min-h-16 items-center gap-4 border-t border-line px-4 py-3 sm:px-6">
      {error ? (
        <p role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      ) : saved ? (
        <p className="animate-fade-in text-sm text-ink-soft">
          {t('composer.saved')}
        </p>
      ) : (
        <p className="text-sm text-ink-faint">
          {usesTouchPointer()
            ? t('composer.hintTouch')
            : t('composer.hintDesktop')}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="ml-auto inline-flex min-h-11 shrink-0 items-center rounded-full bg-mark px-6 font-semibold text-mark-contrast transition-[filter] hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {t('composer.submit')}
      </button>
    </div>
  );
}

export function Composer({ onSubmit }: ComposerProps) {
  const { t } = useTranslation();
  const { value, error, saved, busy, change, submit } = useComposer(onSubmit);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  return (
    <form
      aria-label={t('composer.newNote')}
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
      onClick={(event) => {
        if (
          (event.target as HTMLElement).closest('button, textarea') === null
        ) {
          textareaRef.current?.focus();
        }
      }}
      className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-card focus-within:shadow-focus focus-within:ring-2 focus-within:ring-focus"
    >
      <textarea
        ref={textareaRef}
        autoFocus
        aria-label={t('composer.newNote')}
        placeholder={t('composer.placeholder')}
        value={value}
        onChange={(event) => change(event.target.value)}
        onKeyDown={(event) => {
          if (isSubmitShortcut(event)) {
            event.preventDefault();
            void submit();
          }
        }}
        disabled={busy}
        maxLength={MAX_NOTE_LENGTH}
        className="min-h-0 w-full flex-1 resize-none bg-transparent p-5 text-lg leading-relaxed text-ink placeholder:text-ink-faint focus:outline-none disabled:opacity-60 sm:p-8 sm:text-xl"
      />

      <ComposerFooter error={error} saved={saved} busy={busy} />
    </form>
  );
}
