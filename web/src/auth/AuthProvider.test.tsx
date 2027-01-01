import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { deleteAccount, getCurrentUser, pushSync, signIn } from '../api';
import type {
  RouterToTab,
  TabToRouter,
  WorkerRequest,
  WorkerResponse,
} from '../local/protocol';
import {
  clearUserData,
  migrateLegacyUser,
  setLinkedUser,
} from '../local/store';

vi.mock('../api', () => ({
  getCurrentUser: vi.fn(),
  pushSync: vi.fn(),
  signIn: vi.fn(),
  signOut: vi.fn(),
  signUp: vi.fn(),
  deleteAccount: vi.fn(),
}));

vi.mock('../local/store', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../local/store')>();
  return {
    ...actual,
    setLinkedUser: vi.fn(actual.setLinkedUser),
    clearUserData: vi.fn(),
    migrateLegacyUser: vi.fn().mockResolvedValue(undefined),
  };
});

const mockedSetLinkedUser = vi.mocked(setLinkedUser);
const mockedClearUserData = vi.mocked(clearUserData);
const mockedMigrateLegacyUser = vi.mocked(migrateLegacyUser);

// The store leads in a single-tab test: the router fake elects it, and the
// dedicated worker fake answers every request with an empty result.
class FakeSharedWorker {
  static instances: FakeSharedWorker[] = [];
  readonly port = {
    onmessage: null as ((event: MessageEvent<RouterToTab>) => void) | null,
    postMessage: (message: TabToRouter): void => {
      if (message.kind === 'hello') {
        this.port.onmessage?.({
          data: {
            kind: 'role',
            leader: true,
            leaderTabId: message.tabId,
          },
        } as MessageEvent<RouterToTab>);
      }
    },
  };

  constructor() {
    FakeSharedWorker.instances.push(this);
  }
}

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
      data: { requestId: request.requestId, ok: true, result: [] },
    } as MessageEvent<WorkerResponse>);
  }
}

const ana = { id: 'user-1', email: 'ana@example.com' };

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
  FakeSharedWorker.instances = [];
  vi.stubGlobal('Worker', FakeWorker);
  vi.stubGlobal('SharedWorker', FakeSharedWorker);
  vi.mocked(getCurrentUser).mockResolvedValue(null);
  vi.mocked(pushSync).mockResolvedValue({ revision: 0, notes: [] });
  vi.mocked(signIn).mockResolvedValue(ana);
  // clearAllMocks keeps implementations from the previous test alive.
  vi.mocked(deleteAccount).mockResolvedValue(undefined);
  mockedClearUserData.mockResolvedValue(undefined);
  mockedMigrateLegacyUser.mockResolvedValue(undefined);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('one local database with or without an account', () => {
  it('keeps guest and signed-in notes in the same browser database', async () => {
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
    expect(
      worker.posted.filter((request) => request.op === 'createNote'),
    ).toHaveLength(2);
    expect(
      worker.posted.findLast((request) => request.op === 'createNote'),
    ).toMatchObject({
      op: 'createNote',
      userId: 'browser-local',
    });
  });
});

describe('sync wiring', () => {
  it('runs the initial sync after restoring a session', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(ana);
    vi.mocked(pushSync).mockResolvedValue({ revision: 0, notes: [] });

    renderApp('/app');

    await vi.waitFor(() => expect(pushSync).toHaveBeenCalledWith([]));
  });

  it('never syncs for a guest', async () => {
    renderApp('/');

    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(pushSync).not.toHaveBeenCalled();
  });
});

describe('signing out during sync startup', () => {
  async function signOut(user: ReturnType<typeof userEvent.setup>) {
    await user.click(await screen.findByRole('button', { name: 'Account' }));
    await user.click(screen.getByRole('menuitem', { name: 'sign out' }));
  }

  it('does not start syncing when signing out during the legacy migration', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(ana);
    let finishMigration!: () => void;
    mockedMigrateLegacyUser.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          finishMigration = resolve;
        }),
    );
    const user = userEvent.setup();
    renderApp('/app');

    await vi.waitFor(() =>
      expect(mockedMigrateLegacyUser).toHaveBeenCalledWith(ana.id),
    );
    await signOut(user);
    finishMigration();
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(pushSync).not.toHaveBeenCalled();
    expect(mockedSetLinkedUser).toHaveBeenLastCalledWith(null);
  });

  it('does not surface a sync failure that lands after signing out', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(ana);
    let failPush!: (cause: Error) => void;
    vi.mocked(pushSync).mockImplementation(
      () =>
        new Promise((_, reject) => {
          failPush = reject;
        }),
    );
    const user = userEvent.setup();
    renderApp('/app');

    await vi.waitFor(() => expect(pushSync).toHaveBeenCalledWith([]));
    await signOut(user);
    failPush(new Error('network down'));
    await new Promise((resolve) => setTimeout(resolve, 20));

    await user.click(await screen.findByRole('link', { name: 'open the app' }));
    expect(
      await screen.findByRole('navigation', { name: 'Main' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('legacy migration failure reporting', () => {
  it('surfaces a failed legacy migration instead of swallowing it', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(ana);
    mockedMigrateLegacyUser.mockRejectedValue(new Error('OPFS unavailable'));
    const logged = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);
    renderApp('/app');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /previous version/i,
    );
    expect(logged).toHaveBeenCalledWith(
      expect.stringContaining('legacy'),
      expect.any(Error),
    );
    logged.mockRestore();
    // Syncing the main database still proceeds after the failed migration.
    await vi.waitFor(() => expect(pushSync).toHaveBeenCalledWith([]));
  });
});

describe('sync failure reporting', () => {
  it('surfaces a failed sync instead of staying silent', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(ana);
    vi.mocked(pushSync).mockRejectedValue(new Error('network down'));
    renderApp('/app');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /couldn.t sync notes/i,
    );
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

  it('keeps the menu open with an alert and does not delete the server account when wiping the local database fails', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(ana);
    mockedClearUserData.mockRejectedValue(new Error('storage unavailable'));
    const user = userEvent.setup();
    renderApp('/app');

    await user.click(await screen.findByRole('button', { name: 'Account' }));
    await user.click(screen.getByRole('menuitem', { name: 'delete account' }));
    await user.click(screen.getByRole('button', { name: 'Confirm delete' }));

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(mockedClearUserData).toHaveBeenCalledWith('browser-local');
    expect(deleteAccount).not.toHaveBeenCalled();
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
    expect(mockedClearUserData).toHaveBeenCalledWith('browser-local');
    expect(mockedClearUserData.mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(deleteAccount).mock.invocationCallOrder[0]!,
    );
    await vi.waitFor(() =>
      expect(mockedSetLinkedUser).toHaveBeenLastCalledWith(null),
    );
    expect(
      await screen.findByText('Capture thoughts in seconds.'),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('link', { name: 'open the app' }),
    ).toHaveAttribute('href', '/app');
    expect(
      screen.queryByRole('button', { name: 'Account' }),
    ).not.toBeInTheDocument();
  });
});
