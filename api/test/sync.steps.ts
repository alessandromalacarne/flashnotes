import { randomUUID } from 'node:crypto';
import type request from 'supertest';

export interface NoteBody {
  id: string;
  content: string;
  groups: string[];
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export const CREATED = '2026-01-01T10:00:00.000Z';

export function id(value: number): string {
  return `01900000-0000-7000-8000-${String(value).padStart(12, '0')}`;
}

export function note(overrides: Partial<NoteBody> = {}): NoteBody {
  return {
    id: randomUUID(),
    content: 'buy coffee',
    groups: ['home'],
    createdAt: CREATED,
    updatedAt: CREATED,
    deletedAt: null,
    ...overrides,
  };
}

export function push(
  target: ReturnType<typeof request.agent>,
  notes: NoteBody[],
) {
  return target.post('/sync').send({ notes });
}

// The push response is the merge result in memory; the read proves the row was
// written. Assert both agree after every push that changes a note.
export async function expectPersisted(
  target: ReturnType<typeof request.agent>,
  state: { notes: NoteBody[] },
): Promise<void> {
  const read = await target.get('/sync').expect(200);
  expect(read.body).toEqual(state);
}
