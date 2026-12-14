import { MIN_PASSWORD_LENGTH } from '@flashnotes/core';
import { Trans, useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../auth/auth-context';
import { AuthForm } from '../components/AuthForm';
import { AuthShell } from '../components/AuthShell';

const legalLinkClass = 'text-mark-strong underline-offset-4 hover:underline';

export function SignUpPage() {
  const { signUp } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <AuthShell title={t('signup.title')} subtitle={t('signup.subtitle')}>
      <AuthForm
        submitLabel={t('signup.submit')}
        passwordAutoComplete="new-password"
        passwordHint={t('signup.passwordHint', { min: MIN_PASSWORD_LENGTH })}
        notice={
          <Trans
            i18nKey="signup.notice"
            components={{
              terms: <Link to="/terms" className={legalLinkClass} />,
              privacy: <Link to="/privacy" className={legalLinkClass} />,
            }}
          />
        }
        onSubmit={async (email, password) => {
          if (password.length < MIN_PASSWORD_LENGTH) {
            throw new Error(
              t('signup.passwordTooShort', { min: MIN_PASSWORD_LENGTH }),
            );
          }

          await signUp(email, password);
          navigate('/app', { replace: true });
        }}
        footer={
          <>
            {t('signup.footerPrefix')}{' '}
            <Link
              to="/login"
              className="text-mark-strong underline-offset-4 hover:underline"
            >
              {t('action.signIn')}
            </Link>
          </>
        }
      />
    </AuthShell>
  );
}
