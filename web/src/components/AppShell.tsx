import { useTranslation } from 'react-i18next';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth/auth-context';
import { AccountMenu } from './AccountMenu';
import { LanguageSwitcher } from './LanguageSwitcher';
import { LegalLinks } from './LegalLinks';
import appPkg from '../../package.json';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? 'text-ink' : 'text-ink-faint transition-colors hover:text-ink';

function useAccountActions() {
  const { signOut, deleteAccount } = useAuth();
  const navigate = useNavigate();

  async function signOutAndLeave() {
    await signOut().catch(() => undefined);
    navigate('/', { replace: true });
  }

  async function deleteAndLeave() {
    await deleteAccount();
    navigate('/', { replace: true });
  }

  return { signOutAndLeave, deleteAndLeave };
}

// Surfaced when a sync push fails; cleared by the next successful push.
function SyncFailedBanner() {
  const { t } = useTranslation();
  const { user, syncFailed, migrationFailed } = useAuth();
  const failed = migrationFailed || syncFailed;

  return user && failed ? (
    <p
      role="alert"
      className="mb-2 shrink-0 rounded-lg bg-danger-tint px-3 py-2 text-sm text-danger"
    >
      {t(migrationFailed ? 'sync.migrationFailed' : 'sync.failed')}
    </p>
  ) : null;
}

export function AppShell() {
  const { user } = useAuth();
  const { signOutAndLeave, deleteAndLeave } = useAccountActions();
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const onGroupArea =
    pathname === '/app/groups' || pathname.startsWith('/app/group/');

  return (
    <div className="flex h-dvh flex-col p-3 sm:p-5">
      <nav
        aria-label={t('nav.main')}
        className="flex shrink-0 items-center gap-4 pb-2 text-sm"
      >
        <span className="mr-auto truncate text-xs text-ink-faint">
          {user?.email ?? t('nav.savedOnDevice')}
        </span>
        <NavLink to="/app" end className={navLinkClass}>
          {t('nav.note')}
        </NavLink>
        <NavLink
          to="/app/groups"
          className={() => navLinkClass({ isActive: onGroupArea })}
        >
          {t('nav.groups')}
        </NavLink>
        <LanguageSwitcher />
        {user ? (
          <AccountMenu
            user={user}
            onSignOut={() => void signOutAndLeave()}
            onDeleteAccount={deleteAndLeave}
          />
        ) : (
          <Link
            to="/login"
            className="text-ink-faint transition-colors hover:text-ink"
          >
            {t('nav.signIn')}
          </Link>
        )}
      </nav>

      <SyncFailedBanner />

      <main className="flex min-h-0 flex-1 flex-col">
        <Outlet />
      </main>

      <footer className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 pt-2 text-xs text-ink-faint">
        <span>v{appPkg.version}</span>
        <LegalLinks />
      </footer>
    </div>
  );
}
