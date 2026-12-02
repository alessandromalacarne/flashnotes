import { useTranslation } from 'react-i18next';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth/auth-context';
import { AccountMenu } from './AccountMenu';
import { DemoBanner } from './DemoBanner';
import { LanguageSwitcher } from './LanguageSwitcher';
import appPkg from '../../package.json';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? 'text-ink' : 'text-ink-faint transition-colors hover:text-ink';

export function AppShell() {
  const { user, signOut, deleteAccount } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const onGroupArea =
    pathname === '/app/groups' || pathname.startsWith('/app/group/');

  async function handleSignOut() {
    await signOut().catch(() => undefined);
    navigate('/', { replace: true });
  }

  async function handleDeleteAccount() {
    await deleteAccount();
    navigate('/', { replace: true });
  }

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
            onSignOut={() => void handleSignOut()}
            onDeleteAccount={() => void handleDeleteAccount()}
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

      {user?.isDemo ? <DemoBanner userId={user.id} /> : null}

      <main className="flex min-h-0 flex-1 flex-col">
        <Outlet />
      </main>

      <footer className="shrink-0 pt-2 text-xs text-ink-faint">
        v{appPkg.version}
      </footer>
    </div>
  );
}
