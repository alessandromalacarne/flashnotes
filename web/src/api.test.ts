import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getCurrentUser,
  pushSync,
  readSync,
  signIn,
  signOut,
  signUp,
  type SyncNote,
} from './api';

const note: SyncNote = {
  id: '0195aaaa-1111-7111-8111-111111111111',
  content: 'buy coffee',
  groups: ['home'],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  deletedAt: null,
};

function jsonResponse(body: unknown, init?: ResponseInit): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
}

function stubFetch(...responses: Response[]) {
  const fetchMock = vi.fn();
  for (const response of responses) {
    fetchMock.mockResolvedValueOnce(response);
  }
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('getCurrentUser', () => {
  it('returns the signed-in user', async () => {
    const fetchMock = stubFetch(
      jsonResponse({ user: { id: 'user-1', email: 'ana@example.com' } }),
    );

    await expect(getCurrentUser()).resolves.toEqual({
      id: 'user-1',
      email: 'ana@example.com',
    });
    expect(fetchMock).toHaveBeenCalledWith('/api/auth/me');
  });

  it('returns null when the browser has no session', async () => {
    stubFetch(jsonResponse({ user: null }));

    await expect(getCurrentUser()).resolves.toBeNull();
  });

  it('returns null when the API refuses the session', async () => {
    stubFetch(
      jsonResponse({ message: 'missing_credentials' }, { status: 401 }),
    );

    await expect(getCurrentUser()).resolves.toBeNull();
  });
});

describe('signIn', () => {
  it('posts the credentials and returns the user', async () => {
    const fetchMock = stubFetch(
      jsonResponse({
        user: { id: 'user-1', email: 'ana@example.com' },
        mfaRequired: false,
      }),
    );

    await expect(signIn('ana@example.com', 'secret')).resolves.toEqual({
      id: 'user-1',
      email: 'ana@example.com',
    });
    expect(fetchMock).toHaveBeenCalledWith('/api/auth/sign-in', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'ana@example.com',
        password: 'secret',
      }),
    });
  });

  it('throws the API message when the credentials are wrong', async () => {
    stubFetch(
      jsonResponse({ message: 'Invalid email or password' }, { status: 401 }),
    );

    await expect(signIn('ana@example.com', 'wrong')).rejects.toThrow(
      'Invalid email or password',
    );
  });
});

describe('signUp', () => {
  it('posts the credentials and returns the created user', async () => {
    const fetchMock = stubFetch(
      jsonResponse({ id: 'user-1', email: 'ana@example.com' }, { status: 201 }),
    );

    await expect(signUp('ana@example.com', 'secret')).resolves.toEqual({
      id: 'user-1',
      email: 'ana@example.com',
    });
    expect(fetchMock).toHaveBeenCalledWith('/api/auth/sign-up', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'ana@example.com',
        password: 'secret',
      }),
    });
  });

  it('throws the API message when the email is taken', async () => {
    stubFetch(
      jsonResponse({ message: 'Email already registered' }, { status: 409 }),
    );

    await expect(signUp('ana@example.com', 'secret')).rejects.toThrow(
      'Email already registered',
    );
  });
});

describe('signOut', () => {
  it('posts to the sign-out route', async () => {
    const fetchMock = stubFetch(new Response(null, { status: 204 }));

    await expect(signOut()).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenCalledWith('/api/auth/sign-out', {
      method: 'POST',
    });
  });
});

describe('readSync', () => {
  it('returns the sync state from GET /api/sync', async () => {
    stubFetch(jsonResponse({ revision: 3, notes: [] }));

    await expect(readSync()).resolves.toEqual({ revision: 3, notes: [] });
    expect(vi.mocked(fetch).mock.calls[0]![0]).toBe('/api/sync');
  });

  it('reports the API error message', async () => {
    stubFetch(
      jsonResponse({ message: 'Demo accounts do not sync' }, { status: 403 }),
    );

    await expect(readSync()).rejects.toThrow('Demo accounts do not sync');
  });
});

describe('pushSync', () => {
  it('posts the notes and returns the merged state', async () => {
    const fetchMock = stubFetch(jsonResponse({ revision: 4, notes: [note] }));

    await expect(pushSync([note])).resolves.toEqual({
      revision: 4,
      notes: [note],
    });
    const [path, init] = fetchMock.mock.calls[0]!;
    expect(path).toBe('/api/sync');
    expect(init!.method).toBe('POST');
    expect(JSON.parse(String(init!.body))).toEqual({ notes: [note] });
  });
});
