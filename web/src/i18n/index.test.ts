import { describe, expect, it } from 'vitest';
import { en } from './en';
import i18n from './index';
import { ptBR } from './pt-br';
import { supportedLocales } from './locales';

describe('i18n', () => {
  it('initializes with English and keeps it as the fallback', () => {
    expect(i18n.isInitialized).toBe(true);
    expect(i18n.options.fallbackLng).toEqual(['en']);
    expect(i18n.resolvedLanguage).toBe('en');
  });

  it('translates a key from the English dictionary', () => {
    expect(i18n.t('nav.groups')).toBe('groups');
  });

  it('interpolates values', () => {
    expect(i18n.t('signup.passwordHint', { min: 8 })).toBe(
      'At least 8 characters.',
    );
  });

  it('uses the singular and plural forms of a counted key', () => {
    expect(i18n.t('group.count', { count: 1 })).toBe('1 note');
    expect(i18n.t('group.count', { count: 3 })).toBe('3 notes');
  });

  it('falls back to English for an unsupported language', async () => {
    await i18n.changeLanguage('de');
    expect(i18n.resolvedLanguage).toBe('en');
    expect(i18n.t('nav.groups')).toBe('groups');
    await i18n.changeLanguage('en');
  });

  it('caches the chosen language in localStorage', async () => {
    await i18n.changeLanguage('en');
    expect(window.localStorage.getItem('flashnotes-language')).toBe('en');
  });

  it('configures supported languages and safe interpolation', () => {
    expect(i18n.options.supportedLngs).toContain('en');
    expect(i18n.options.supportedLngs).toContain('pt-BR');
    expect(i18n.options.interpolation?.escapeValue).toBe(false);
  });

  it('declares English and Brazilian Portuguese as the available locales', () => {
    expect(supportedLocales).toEqual([
      { code: 'en', label: 'English' },
      { code: 'pt-BR', label: 'Português (Brasil)' },
    ]);
  });

  it('does not claim server sync is unavailable', () => {
    expect(en.login.subtitle).not.toContain('not available');
    expect(en.signup.subtitle).not.toContain('not available');
    expect(en.landing.saveNote).not.toContain('not available');
    expect(en.login.subtitle).toContain('sync');
    expect(en.signup.subtitle).toContain('sync');
  });

  it('exposes the full English dictionary', () => {
    expect(en.nav.signIn).toBe('sign in');
    expect(en.composer.saved).toBe('note saved');
    expect(en.groupsPage.loadFailed).toBe('Could not load the groups');
  });
});

describe('i18n pt-BR', () => {
  it('translates a key from the Brazilian Portuguese dictionary', async () => {
    await i18n.changeLanguage('pt-BR');
    expect(i18n.resolvedLanguage).toBe('pt-BR');
    expect(i18n.t('nav.groups')).toBe(ptBR.nav.groups);
    expect(i18n.t('signup.passwordHint', { min: 8 })).toBe(
      'Pelo menos 8 caracteres.',
    );
    await i18n.changeLanguage('en');
  });

  it('does not claim server sync is unavailable', () => {
    expect(ptBR.login.subtitle).not.toContain('ainda não está disponível');
    expect(ptBR.signup.subtitle).not.toContain('ainda não está disponível');
    expect(ptBR.landing.saveNote).not.toContain('ainda não está disponível');
    expect(ptBR.login.subtitle).toContain('sincronizar');
    expect(ptBR.signup.subtitle).toContain('sincronizar');
  });

  it('uses the singular and plural forms of a counted key', async () => {
    await i18n.changeLanguage('pt-BR');
    expect(i18n.t('group.count', { count: 1 })).toBe('1 nota');
    expect(i18n.t('group.count', { count: 3 })).toBe('3 notas');
    await i18n.changeLanguage('en');
  });
});
