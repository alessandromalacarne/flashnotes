import type { User } from '@flashnotes/core';

export type { User };

// A note as the sync endpoints carry it: already parsed, with tombstones.
export interface SyncNote {
  id: string;
  content: string;
  groups: string[];
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface SyncState {
  revision: number;
  notes: SyncNote[];
}

function errorMessage(body: unknown, status: number): string {
  if (body && typeof body === 'object' && 'message' in body) {
    const message = (body as { message: unknown }).message;
    if (Array.isArray(message) && message.length > 0) {
      return String(message[0]);
    }
    if (typeof message === 'string') {
      return message;
    }
  }
  return `Error ${status}`;
}

async function request(path: string, init?: RequestInit): Promise<Response> {
  const response = await fetch(path, init);
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    throw new Error(errorMessage(body, response.status));
  }
  return response;
}

export async function getCurrentUser(): Promise<User | null> {
  const response = await fetch('/api/auth/me');
  if (!response.ok) {
    return null;
  }

  const body = (await response.json()) as { user: User | null };
  return body.user;
}

export async function signIn(email: string, password: string): Promise<User> {
  const response = await request('/api/auth/sign-in', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const body = (await response.json()) as { user: User };
  return body.user;
}

export async function signUp(email: string, password: string): Promise<User> {
  const response = await request('/api/auth/sign-up', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  return (await response.json()) as User;
}

export async function startDemo(): Promise<User> {
  const response = await request('/api/auth/demo', { method: 'POST' });
  const body = (await response.json()) as { user: User };
  return body.user;
}

export async function signOut(): Promise<void> {
  await request('/api/auth/sign-out', { method: 'POST' });
}

export async function readSync(): Promise<SyncState> {
  return (await request('/api/sync')).json() as Promise<SyncState>;
}

export async function pushSync(notes: SyncNote[]): Promise<SyncState> {
  const response = await request('/api/sync', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ notes }),
  });
  return (await response.json()) as SyncState;
}
