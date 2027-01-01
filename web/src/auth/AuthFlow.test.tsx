import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { getCurrentUser, signIn, signOut, signUp } from '../api';
import { createNote, listGroups, listNotes } from '../local/store';

vi.mock('../api', () => ({
  getCurrentUser: vi.fn(),
  signIn: vi.fn(),
  signOut: vi.fn(),
  signUp: vi.fn(),
  pushSync: vi.fn().mockResolvedValue({ revision: 0, notes: [] }),
}));

vi.mock('../local/store', () => ({
  setMutationSync: vi.fn(),
  createNote: vi.fn(),
  deleteNote: vi.fn(),
  deleteGroup: vi.fn(),
  listNotes: vi.fn(),
  listGroups: vi.fn(),
  setLinkedUser: vi.fn(),
  subscribeNotesChanged: vi.fn(() => () => undefined),
  migrateLegacyUser: vi.fn().mockResolvedValue(undefined),
  readAllNotes: vi.fn().mockResolvedValue([]),
  readSyncNote: vi.fn().mockResolvedValue(null),
  applyServerNotes: vi.fn().mockResolvedValue(undefined),
  clearUserData: vi.fn().mockResolvedValue(undefined),
  BROWSER_DATABASE_ID: 'browser-local',
  updateNote: vi.fn(),
}));

const mockedGetCurrentUser = vi.mocked(getCurrentUser);
const mockedCreateNote = vi.mocked(createNote);
const mockedListNotes = vi.mocked(listNotes);
const mockedListGroups = vi.mocked(listGroups);
const mockedSignIn = vi.mocked(signIn);
const mockedSignOut = vi.mocked(signOut);
const mockedSignUp = vi.mocked(signUp);

const ana = { id: 'user-1', email: 'ana@example.com' };

function renderApp(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

async function fillCredentials(email: string, password: string) {
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText(/email/i), email);
  await user.type(screen.getByLabelText(/password/i), password);
  return user;
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedGetCurrentUser.mockResolvedValue(null);
  mockedCreateNote.mockResolvedValue({
    id: 'note-1',
    content: 'hello',
    createdAt: '2026-10-14T00:00:00.000Z',
    updatedAt: '2026-10-14T00:00:00.000Z',
    groups: [],
  });
  mockedListNotes.mockResolvedValue([]);
  mockedListGroups.mockResolvedValue([]);
  mockedSignIn.mockResolvedValue(ana);
  mockedSignUp.mockResolvedValue(ana);
});

describe('app access', () => {
  it('keeps anonymous visitors in the local notes workspace', async () => {
    renderApp('/app');

    expect(
      await screen.findByRole('textbox', { name: /new note/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /sign in/i })).toBeInTheDocument();
    expect(screen.queryByLabelText(/email/i)).not.toBeInTheDocument();
  });

  it('sends signed-in visitors from the login page to the app', async () => {
    mockedGetCurrentUser.mockResolvedValue(ana);
    renderApp('/login');

    expect(
      await screen.findByRole('textbox', { name: /note/i }),
    ).toBeInTheDocument();
  });
});

describe('signing in', () => {
  it('signs in and lands on the composer', async () => {
    renderApp('/login');
    const user = await fillCredentials(
      'ana@example.com',
      'correct horse battery',
    );

    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(mockedSignIn).toHaveBeenCalledWith(
      'ana@example.com',
      'correct horse battery',
    );
    expect(
      await screen.findByRole('textbox', { name: /note/i }),
    ).toBeInTheDocument();
  });

  it('can be opened optionally and returns to the local composer after sign-in', async () => {
    renderApp('/login');
    const user = await fillCredentials(
      'ana@example.com',
      'correct horse battery',
    );

    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(
      await screen.findByRole('textbox', { name: /new note/i }),
    ).toBeInTheDocument();
  });

  it('shows the API error and stays on the login page', async () => {
    mockedSignIn.mockRejectedValue(new Error('Invalid email or password'));
    renderApp('/login');
    const user = await fillCredentials('ana@example.com', 'wrong password');

    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Invalid email or password',
    );
    expect(
      screen.queryByRole('textbox', { name: /note/i }),
    ).not.toBeInTheDocument();
  });
});

describe('signing up', () => {
  it('requires a password with at least 12 characters', async () => {
    renderApp('/signup');
    const user = await fillCredentials('ana@example.com', 'too short');

    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Use at least 12 characters',
    );
    expect(mockedSignUp).not.toHaveBeenCalled();
  });

  it('shows the terms and privacy notice links before signing up', async () => {
    renderApp('/signup');
    const main = await screen.findByRole('main');

    expect(
      within(main).getByRole('link', { name: 'Terms of Use' }),
    ).toHaveAttribute('href', '/terms');
    expect(
      within(main).getByRole('link', { name: 'Privacy Notice' }),
    ).toHaveAttribute('href', '/privacy');
  });

  it('links to the legal pages from the auth page footer', async () => {
    renderApp('/login');

    const footer = await screen.findByRole('contentinfo');
    expect(
      within(footer).getByRole('link', { name: 'Terms of Use' }),
    ).toHaveAttribute('href', '/terms');
    expect(
      within(footer).getByRole('link', { name: 'Privacy Notice' }),
    ).toHaveAttribute('href', '/privacy');
  });

  it('creates the account and lands on the composer', async () => {
    renderApp('/signup');
    const user = await fillCredentials(
      'ana@example.com',
      'correct horse battery',
    );

    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(mockedSignUp).toHaveBeenCalledWith(
      'ana@example.com',
      'correct horse battery',
    );
    expect(
      await screen.findByRole('textbox', { name: /note/i }),
    ).toBeInTheDocument();
  });
});

describe('signing out', () => {
  it('ends the session and returns to the local workspace', async () => {
    mockedGetCurrentUser.mockResolvedValue(ana);
    renderApp('/app');
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: 'Account' }));
    await user.click(screen.getByRole('menuitem', { name: 'sign out' }));

    expect(mockedSignOut).toHaveBeenCalled();
    expect(
      await screen.findByRole('heading', { name: /capture thoughts/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('textbox', { name: /new note/i }),
    ).toBeInTheDocument();
  });
});
