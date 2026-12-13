import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth/auth-context';
import { returnTo } from '../auth/return-to';
import { AuthForm } from '../components/AuthForm';
import { AuthShell } from '../components/AuthShell';
import { OpenAppLink } from '../components/OpenAppLink';

export function LoginPage() {
  const { signIn } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const from = returnTo(location.state);

  return (
    <AuthShell title={t('login.title')} subtitle={t('login.subtitle')}>
      <AuthForm
        submitLabel={t('login.submit')}
        passwordAutoComplete="current-password"
        onSubmit={async (email, password) => {
          await signIn(email, password);
          navigate(from, { replace: true });
        }}
        footer={
          <>
            {t('login.footerPrefix')}{' '}
            <Link
              to="/signup"
              className="text-mark-strong underline-offset-4 hover:underline"
            >
              {t('action.createAccount')}
            </Link>
          </>
        }
      />

      <OpenAppLink to={from} className="mt-4" />
    </AuthShell>
  );
}
