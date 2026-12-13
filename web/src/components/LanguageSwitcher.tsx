import { useTranslation } from 'react-i18next';
import { supportedLocales, type LocaleOption } from '../i18n/locales';

interface LanguageSwitcherProps {
  locales?: readonly LocaleOption[];
}

export function LanguageSwitcher({
  locales = supportedLocales,
}: LanguageSwitcherProps) {
  const { i18n, t } = useTranslation();

  if (locales.length < 2) {
    return null;
  }

  return (
    <label className="group relative inline-flex items-center text-sm">
      <span className="sr-only">{t('nav.language')}</span>
      <select
        value={i18n.resolvedLanguage ?? i18n.language}
        onChange={(event) => void i18n.changeLanguage(event.target.value)}
        className="cursor-pointer appearance-none bg-transparent pr-4 text-sm leading-normal text-ink-faint transition-colors hover:text-ink"
      >
        {locales.map((locale) => (
          <option key={locale.code} value={locale.code}>
            {locale.label}
          </option>
        ))}
      </select>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="pointer-events-none absolute right-0 h-3 w-3 text-ink-faint transition-colors group-hover:text-ink"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </label>
  );
}
