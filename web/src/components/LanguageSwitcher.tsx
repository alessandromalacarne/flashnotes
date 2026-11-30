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
    <label className="flex items-center text-xs text-ink-faint">
      <span className="sr-only">{t('nav.language')}</span>
      <select
        value={i18n.resolvedLanguage ?? i18n.language}
        onChange={(event) => void i18n.changeLanguage(event.target.value)}
        className="rounded-full border border-line bg-paper px-2 py-1 text-ink-soft focus:border-mark-strong focus:outline-none"
      >
        {locales.map((locale) => (
          <option key={locale.code} value={locale.code}>
            {locale.label}
          </option>
        ))}
      </select>
    </label>
  );
}
