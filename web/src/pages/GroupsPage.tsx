import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import {
  listGroups,
  deleteGroup,
  subscribeNotesChanged,
  type GroupWithCount,
} from '../local/store';
import { GroupCard } from '../components/GroupCard';

function useGroupList() {
  const { i18n } = useTranslation();
  const [groups, setGroups] = useState<GroupWithCount[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let latestLoad = 0;

    const load = (): void => {
      const loadId = ++latestLoad;
      listGroups()
        .then((loaded) => {
          if (active && loadId === latestLoad) {
            setGroups(loaded);
          }
        })
        .catch((cause: unknown) => {
          if (active && loadId === latestLoad) {
            setError(
              cause instanceof Error
                ? cause.message
                : i18n.t('groupsPage.loadFailed'),
            );
          }
        });
    };

    load();
    const unsubscribe = subscribeNotesChanged(load);

    return () => {
      active = false;
      unsubscribe();
    };
  }, [i18n]);

  return { groups, error, setGroups, setError };
}

function useGroups() {
  const { t } = useTranslation();
  const { groups, error, setGroups, setError } = useGroupList();

  async function remove(id: string) {
    try {
      await deleteGroup(id);
      setGroups((current) =>
        current === null ? current : current.filter((group) => group.id !== id),
      );
      setError(null);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : t('groupsPage.deleteFailed'),
      );
    }
  }

  return { groups, error, remove };
}

export function GroupsPage() {
  const { t } = useTranslation();
  const { groups, error, remove } = useGroups();

  return (
    <section className="flex min-h-0 flex-1 flex-col overflow-y-auto rounded-xl border border-line bg-surface p-5 shadow-card sm:p-8">
      <h1 className="text-sm font-medium tracking-widest text-ink-faint uppercase">
        {t('groupsPage.title')}
      </h1>

      {error ? (
        <p role="alert" className="mt-4 text-sm font-medium text-danger">
          {error}
        </p>
      ) : null}

      {groups === null ? (
        <p role="status" className="mt-4 text-sm text-ink-faint">
          {t('groupsPage.loading')}
        </p>
      ) : groups.length === 0 ? (
        <p className="mt-4 text-sm text-ink-soft">
          {t('groupsPage.empty')}{' '}
          <Link
            to="/app"
            className="text-mark-strong underline-offset-4 hover:underline"
          >
            {t('action.writeNote')}
          </Link>{' '}
          {t('groupsPage.emptyTail')}
        </p>
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {groups.map((group) => (
            <GroupCard key={group.id} group={group} onDelete={remove} />
          ))}
        </ul>
      )}
    </section>
  );
}
