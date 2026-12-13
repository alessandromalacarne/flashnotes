import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '../i18n';
import { LanguageSwitcher } from './LanguageSwitcher';

const twoLocales = [
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Español' },
];

describe('LanguageSwitcher', () => {
  beforeEach(async () => {
    vi.restoreAllMocks();
    await i18n.changeLanguage('en');
  });

  it('stays hidden while only one locale is supported', () => {
    const { container } = render(
      <LanguageSwitcher locales={[{ code: 'en', label: 'English' }]} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it('lists every supported locale and marks the active one', () => {
    render(<LanguageSwitcher locales={twoLocales} />);

    const select = screen.getByRole('combobox', { name: 'Language' });
    expect(select).toHaveValue('en');
    expect(screen.getByRole('option', { name: 'English' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Español' })).toBeInTheDocument();
  });

  it('matches the nav text buttons instead of a bordered pill', () => {
    const { container } = render(<LanguageSwitcher locales={twoLocales} />);

    const select = screen.getByRole('combobox', { name: 'Language' });
    expect(select.className).not.toMatch(/\brounded-full\b|\bbg-paper\b/);
    expect(select).toHaveClass(
      'appearance-none',
      'bg-transparent',
      'text-sm',
      'text-ink-faint',
    );
    expect(container.querySelector('svg')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
  });

  it('switches the active language when another locale is chosen', async () => {
    const user = userEvent.setup();
    const change = vi.spyOn(i18n, 'changeLanguage');
    render(<LanguageSwitcher locales={twoLocales} />);

    await user.selectOptions(screen.getByRole('combobox'), 'es');

    expect(change).toHaveBeenCalledWith('es');
  });
});
