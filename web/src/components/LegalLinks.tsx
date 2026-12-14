import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

const linkClass =
  'text-ink-faint transition-colors hover:text-ink underline-offset-4 hover:underline';

interface LegalLinksProps {
  className?: string;
}

export function LegalLinks({ className = '' }: LegalLinksProps) {
  const { t } = useTranslation();

  return (
    <nav
      aria-label={t('legal.label')}
      className={`flex flex-wrap items-center gap-x-3 gap-y-1 ${className}`}
    >
      <Link to="/terms" className={linkClass}>
        {t('legal.terms')}
      </Link>
      <Link to="/privacy" className={linkClass}>
        {t('legal.privacy')}
      </Link>
    </nav>
  );
}
