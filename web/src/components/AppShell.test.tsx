import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import appPkg from '../../package.json';
import { AppShell } from './AppShell';

vi.mock('../auth/auth-context', () => ({
  useAuth: () => ({ user: null, loading: false }),
}));

describe('AppShell', () => {
  it('shows the app version in the footer', () => {
    render(
      <MemoryRouter initialEntries={['/app']}>
        <AppShell />
      </MemoryRouter>,
    );

    expect(screen.getByText(`v${appPkg.version}`)).toBeInTheDocument();
  });
});
