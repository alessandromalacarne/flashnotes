import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

interface OpenAppLinkProps {
  to: string;
  className?: string;
}

export function OpenAppLink({ to, className }: OpenAppLinkProps) {
  const { t } = useTranslation();

  return (
    <Link
      to={to}
      className={`inline-flex min-h-12 items-center justify-center rounded-full border border-line px-7 text-ink-soft transition-colors hover:border-ink-faint hover:text-ink ${className ?? ''}`}
    >
      {t('action.openApp')}
    </Link>
  );
}
