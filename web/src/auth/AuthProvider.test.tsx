import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { deleteAccount, getCurrentUser, signIn } from '../api';
import type { WorkerRequest, WorkerResponse } from '../local/protocol';
import { setLocalUser } from '../local/store';

vi.mock('../api', () => ({
  getCurrentUser: vi.fn(),
  signIn: vi.fn(),
  signOut: vi.fn(),
  signUp: vi.fn(),
  startDemo: vi.fn(),
  deleteAccount: vi.fn(),
}));

vi.mock('../local/store', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../local/store')>();
  return { ...actual, setLocalUser: vi.fn(actual.setLocalUser) };
});

const mockedSetLocalUser = vi.mocked(setLocalUser);

class FakeWorker {
  static instances: FakeWorker[] = [];
  onmessage: ((event: MessageEvent<WorkerResponse>) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  readonly posted: WorkerRequest[] = [];

  constructor() {
    FakeWorker.instances.push(this);
  }

  postMessage(request: WorkerRequest): void {
    this.posted.push(request);
    this.onmessage?.({
      data: { id: request.id, ok: true, result: [] },
    } as MessageEvent<WorkerResponse>);
  }
}

const ana = { id: 'user-1', email: 'ana@example.com', isDemo: false };

function renderApp(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  FakeWorker.instances = [];
  vi.stubGlobal('Worker', FakeWorker);
  vi.mocked(getCurrentUser).mockResolvedValue(null);
  vi.mocked(signIn).mockResolvedValue(ana);
  // clearAllMocks keeps implementations from the previous test alive.
  vi.mocked(deleteAccount).mockResolvedValue(undefined);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('auth restoration for the local store', () => {
  it('forwards guest notes to the browser database and account notes to the user database', async () => {
    const user = userEvent.setup();
    renderApp('/');

    const guestComposer = await screen.findByRole('textbox', {
      name: /new note/i,
    });
    await user.type(guestComposer, 'buy coffee @home{Shift>}{Enter}{/Shift}');

    expect(await screen.findByText('note saved')).toBeInTheDocument();
    const worker = FakeWorker.instances[0]!;
    expect(worker.posted[0]).toMatchObject({
      op: 'createNote',
      userId: 'browser-local',
    });

    await user.click(
      within(screen.getByRole('navigation', { name: /account/i })).getByRole(
        'link',
        { name: /sign in/i },
      ),
    );
    await user.type(await screen.findByLabelText(/email/i), ana.email);
    await user.type(
      screen.getByLabelText(/password/i),
      'correct horse battery',
    );
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    const accountComposer = await screen.findByRole('textbox', {
      name: /note/i,
    });
    await user.type(accountComposer, 'tea @work{Shift>}{Enter}{/Shift}');

    expect(await screen.findByText('note saved')).toBeInTheDocument();
    expect(worker.posted[1]).toMatchObject({
      op: 'createNote',
      userId: 'user-1',
    });
  });
});

describe('account deletion', () => {
  it('keeps the menu open with an alert when the delete request fails', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(ana);
    vi.mocked(deleteAccount).mockRejectedValue(new Error('failed'));
    const user = userEvent.setup();
    renderApp('/app');

    await user.click(await screen.findByRole('button', { name: 'Account' }));
    await user.click(screen.getByRole('menuitem', { name: 'delete account' }));
    await user.click(screen.getByRole('button', { name: 'Confirm delete' }));

    await vi.waitFor(() => expect(deleteAccount).toHaveBeenCalledTimes(1));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('menu', { name: 'Account' })).toBeInTheDocument();
  });

  it('deletes the account and returns to the landing page signed out', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(ana);
    const user = userEvent.setup();
    renderApp('/app');

    await user.click(await screen.findByRole('button', { name: 'Account' }));
    await user.click(screen.getByRole('menuitem', { name: 'delete account' }));
    await user.click(screen.getByRole('button', { name: 'Confirm delete' }));

    await vi.waitFor(() => expect(deleteAccount).toHaveBeenCalledTimes(1));
    await vi.waitFor(() =>
      expect(mockedSetLocalUser).toHaveBeenLastCalledWith(null),
    );
    expect(
      await screen.findByText('Capture thoughts in seconds.'),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('button', { name: 'Try demo' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Account' }),
    ).not.toBeInTheDocument();
  });
});
