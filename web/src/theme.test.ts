import { beforeEach, describe, expect, it } from 'vitest';
import { applyTheme, readTheme } from './theme';

describe('theme', () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
  });

  it('returns the stored theme when one was persisted', () => {
    localStorage.setItem('flashnotes:theme', 'dark');

    expect(readTheme()).toBe('dark');
  });

  it('falls back to light when nothing is stored and matchMedia is unavailable', () => {
    expect(readTheme()).toBe('light');
  });

  it('follows prefers-color-scheme when nothing is stored', () => {
    const original = window.matchMedia;
    window.matchMedia = (query: string) =>
      ({
        matches: query === '(prefers-color-scheme: dark)',
      }) as MediaQueryList;

    try {
      expect(readTheme()).toBe('dark');
    } finally {
      window.matchMedia = original;
    }
  });

  it('applyTheme sets data-theme and persists the choice', () => {
    applyTheme('dark');

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('flashnotes:theme')).toBe('dark');

    applyTheme('light');

    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem('flashnotes:theme')).toBe('light');
  });
});
