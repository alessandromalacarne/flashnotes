import { extractGroups } from '@flashnotes/core';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Group, Note } from '../local/store';
import { isSubmitShortcut } from '../shortcuts';

const iconButtonClass =
  'flex h-10 w-10 items-center justify-center rounded-full text-ink-faint transition-[color,opacity,background-color] hover:bg-paper focus-visible:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100 disabled:cursor-not-allowed disabled:opacity-50';

const solidButtonClass =
  'inline-flex min-h-9 items-center rounded-full bg-mark px-4 text-sm font-semibold text-mark-contrast transition-[filter] hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50';

const ghostButtonClass =
  'inline-flex min-h-9 items-center rounded-full px-4 text-sm text-ink-soft transition-colors hover:bg-paper hover:text-ink disabled:cursor-not-allowed disabled:opacity-50';

function PencilIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      className="h-5 w-5"
    >
      <path d="M4 20h4L18.5 9.5a2.828 2.828 0 0 0-4-4L4 16v4Z" />
      <path d="M13.5 6.5 17.5 10.5" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      className="h-3 w-3"
    >
      <path d="M5 5l14 14M19 5 5 19" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      className="h-5 w-5"
    >
      <path d="M4 7h16" />
      <path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
      <path d="M6 7l1 12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-12" />
      <path d="M10 11v6M14 11v6" />
    </svg>
  );
}

interface NoteCardProps {
  note: Note;
  onUpdate: (id: string, content: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

function failureOf(cause: unknown, fallback: string): string {
  return cause instanceof Error ? cause.message : fallback;
}

// Editing keeps the note in the groups it already belongs to. Groups typed in
// the draft still add on top, and the parser dedupes the overlap.
function withCurrentGroups(content: string, groups: Group[]): string {
  const present = new Set(extractGroups(content));
  const missing = groups
    .map((group) => group.name)
    .filter((name) => !present.has(name))
    .map((name) => `@${name}`);

  return [content, ...missing].filter((part) => part.length > 0).join(' ');
}

function withoutGroup(note: Note, group: Group): string | null {
  const remaining = note.groups.filter((entry) => entry.id !== group.id);
  if (remaining.length === 0) {
    return null;
  }

  return `${note.content} ${remaining.map((entry) => `@${entry.name}`).join(' ')}`;
}

// Busy and error state for the mutations of a note; `run` clears the previous
// error and reports whether the action landed.
function useNoteMutations({ note, onUpdate, onDelete }: NoteCardProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(
    action: () => Promise<void>,
    fallback: string,
  ): Promise<boolean> {
    setError(null);
    setBusy(true);
    try {
      await action();
      return true;
    } catch (cause) {
      setError(failureOf(cause, fallback));
      return false;
    } finally {
      setBusy(false);
    }
  }

  function clearError() {
    setError(null);
  }

  function save(content: string) {
    return run(() => onUpdate(note.id, content), 'Could not update the note');
  }

  function removeGroup(group: Group) {
    const content = withoutGroup(note, group);
    if (content === null) {
      return Promise.resolve(false);
    }

    return run(() => onUpdate(note.id, content), 'Could not remove the group');
  }

  function remove() {
    return run(() => onDelete(note.id), 'Could not delete the note');
  }

  return { busy, error, clearError, save, removeGroup, remove };
}

function useNoteEditor({ note, onUpdate, onDelete }: NoteCardProps) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(note.content);
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);

  function startEditing() {
    setDraft(note.content);
    mutations.clearError();
    setEditing(true);
  }

  function cancelEditing() {
    setEditing(false);
    mutations.clearError();
  }

  function changeDraft(value: string) {
    setDraft(value);
    mutations.clearError();
  }

  async function save() {
    const saved = await mutations.save(
      withCurrentGroups(draft.trim(), note.groups),
    );
    if (saved) {
      setEditing(false);
    } catch (cause) {
      setError(failureOf(cause, t('note.updateFailed')));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!(await mutations.remove())) {
      setConfirming(false);
      setError(failureOf(cause, t('note.deleteFailed')));
      setBusy(false);
    }
  }

  return {
    draft,
    editing,
    confirming,
    busy: mutations.busy,
    error: mutations.error,
    startEditing,
    cancelEditing,
    changeDraft,
    save,
    remove,
    removeGroup: mutations.removeGroup,
    setConfirming,
  };
}

function EditForm({
  draft,
  busy,
  onChange,
  onSave,
  onCancel,
}: {
  draft: string;
  busy: boolean;
  onChange: (value: string) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation();

  return (
    <>
      <textarea
        autoFocus
        rows={3}
        disabled={busy}
        aria-label={t('note.edit')}
        value={draft}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            onCancel();
          }
          if (isSubmitShortcut(event)) {
            event.preventDefault();
            onSave();
          }
        }}
        className="w-full resize-y rounded-xl border border-line bg-paper p-3 leading-relaxed text-ink focus:border-mark-strong focus:outline-none disabled:opacity-60"
      />

      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={onSave}
          className={solidButtonClass}
        >
          {t('note.save')}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onCancel}
          className={ghostButtonClass}
        >
          {t('note.cancel')}
        </button>
      </div>
    </>
  );
}

function NoteActions({
  busy,
  confirming,
  onEdit,
  onConfirming,
  onDelete,
}: {
  busy: boolean;
  confirming: boolean;
  onEdit: () => void;
  onConfirming: (value: boolean) => void;
  onDelete: () => void;
}) {
  const { t } = useTranslation();

  return (
    <>
      <button
        type="button"
        onClick={onEdit}
        aria-label={t('note.edit')}
        className={`${iconButtonClass} hover:text-ink`}
      >
        <PencilIcon />
      </button>

      {confirming ? (
        <button
          type="button"
          disabled={busy}
          aria-label={t('note.confirmDelete')}
          onBlur={() => onConfirming(false)}
          onClick={onDelete}
          className="inline-flex min-h-10 items-center rounded-full bg-danger-tint px-3 text-xs font-medium text-danger transition-[filter] hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {t('note.confirmQuestion')}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => onConfirming(true)}
          aria-label={t('note.delete')}
          className={`${iconButtonClass} hover:text-danger`}
        >
          <TrashIcon />
        </button>
      )}
    </>
  );
}

function GroupChip({
  group,
  removable,
  busy,
  onRemove,
}: {
  group: Group;
  removable: boolean;
  busy: boolean;
  onRemove: () => void;
}) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-mark-tint py-1 pr-1 pl-2.5 text-xs font-medium text-mark-strong">
      @{group.name}
      {removable ? (
        <button
          type="button"
          disabled={busy}
          onClick={onRemove}
          aria-label={`Remove group @${group.name}`}
          className="flex h-5 w-5 items-center justify-center rounded-full transition-colors hover:bg-mark/20 hover:text-danger disabled:cursor-not-allowed disabled:opacity-50"
        >
          <CloseIcon />
        </button>
      ) : null}
    </span>
  );
}

export function NoteCard({ note, onUpdate, onDelete }: NoteCardProps) {
  const { i18n } = useTranslation();
  const editor = useNoteEditor({ note, onUpdate, onDelete });
  const dateFormat = useMemo(
    () =>
      new Intl.DateTimeFormat(i18n.resolvedLanguage ?? 'en', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }),
    [i18n.resolvedLanguage],
  );

  return (
    <li className="group rounded-xl border border-line bg-surface-raised p-5 shadow-card">
      {editor.editing ? (
        <EditForm
          draft={editor.draft}
          busy={editor.busy}
          onChange={editor.changeDraft}
          onSave={() => void editor.save()}
          onCancel={editor.cancelEditing}
        />
      ) : (
        <p className="whitespace-pre-wrap leading-relaxed text-ink">
          {note.content}
        </p>
      )}

      {editor.error ? (
        <p role="alert" className="mt-3 text-sm font-medium text-danger">
          {editor.error}
        </p>
      ) : null}

      <footer className="mt-3 flex flex-wrap items-center gap-2">
        {note.groups.map((group) => (
          <GroupChip
            key={group.id}
            group={group}
            busy={editor.busy}
            removable={!editor.editing && note.groups.length > 1}
            onRemove={() => void editor.removeGroup(group)}
          />
        ))}

        <div className="ml-auto flex items-center gap-1">
          <time dateTime={note.createdAt} className="text-xs text-ink-faint">
            {dateFormat.format(new Date(note.createdAt))}
          </time>

          {editor.editing ? null : (
            <NoteActions
              busy={editor.busy}
              confirming={editor.confirming}
              onEdit={editor.startEditing}
              onConfirming={editor.setConfirming}
              onDelete={() => void editor.remove()}
            />
          )}
        </div>
      </footer>
    </li>
  );
}
