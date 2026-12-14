import { cleanup, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import i18n from '../i18n';
import { PRIVACY_CONTACT_EMAIL } from '../legal/types';
import { PrivacyPage } from './PrivacyPage';
import { TermsPage } from './TermsPage';

function renderLegalPage(page: ReactNode) {
  return render(<MemoryRouter>{page}</MemoryRouter>);
}

afterEach(async () => {
  cleanup();
  await i18n.changeLanguage('en');
});

describe('PrivacyPage', () => {
  it('renders the English notice with the contact channel and legal links', () => {
    renderLegalPage(<PrivacyPage />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Privacy Notice' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Brazilian General Data Protection Law/),
    ).toBeInTheDocument();
    const contactLinks = screen.getAllByRole('link', {
      name: PRIVACY_CONTACT_EMAIL,
    });
    expect(contactLinks.length).toBeGreaterThan(0);
    expect(contactLinks[0]).toHaveAttribute(
      'href',
      `mailto:${PRIVACY_CONTACT_EMAIL}`,
    );
    expect(screen.getByRole('link', { name: 'Terms of Use' })).toHaveAttribute(
      'href',
      '/terms',
    );
    expect(
      screen.getByRole('link', { name: 'Back to flashnotes' }),
    ).toHaveAttribute('href', '/');
  });

  it('renders the Brazilian Portuguese notice after a language change', async () => {
    await i18n.changeLanguage('pt-BR');
    renderLegalPage(<PrivacyPage />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Aviso de Privacidade' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Última atualização: 14 de dezembro de 2026'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Termos de Uso' })).toHaveAttribute(
      'href',
      '/terms',
    );
  });
});

describe('TermsPage', () => {
  it('renders the English terms with the contact channel', () => {
    renderLegalPage(<TermsPage />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Terms of Use' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/governed by the laws/i)).toBeInTheDocument();
    const contactLinks = screen.getAllByRole('link', {
      name: PRIVACY_CONTACT_EMAIL,
    });
    expect(contactLinks.length).toBeGreaterThan(0);
    expect(contactLinks[0]).toHaveAttribute(
      'href',
      `mailto:${PRIVACY_CONTACT_EMAIL}`,
    );
    expect(
      screen.getByRole('link', { name: 'Privacy Notice' }),
    ).toHaveAttribute('href', '/privacy');
  });

  it('renders the Brazilian Portuguese terms after a language change', async () => {
    await i18n.changeLanguage('pt-BR');
    renderLegalPage(<TermsPage />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Termos de Uso' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/regidos pelas leis da República Federativa do Brasil/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Aviso de Privacidade' }),
    ).toHaveAttribute('href', '/privacy');
  });
});
