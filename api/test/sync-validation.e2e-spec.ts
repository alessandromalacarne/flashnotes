import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { PrismaService } from '../src/prisma/prisma.service.js';
import { createTestApp, signedInAgent, truncateAll } from './test-app.js';
import { CREATED, id, note, push, type NoteBody } from './sync.steps.js';

const invalidNotes: Array<[string, NoteBody, string]> = [
  [
    'content without text besides the group',
    note({ content: '' }),
    'The note needs text besides the @group',
  ],
  ['content over the limit', note({ content: 'x'.repeat(10_001) }), '10000'],
  [
    'grouped content whose markers push the note over the limit',
    note({ content: 'a'.repeat(10_000) }),
    '10000',
  ],
  [
    'more than 32 groups',
    note({
      groups: Array.from({ length: 33 }, (_, index) => `group-${index}`),
    }),
    '32',
  ],
  ['a group name over 72 characters', note({ groups: ['g'.repeat(73)] }), '72'],
  [
    'a group name the parser cannot read back',
    note({ groups: ['home work'] }),
    'Sync note groups must match the trailing @group markers',
  ],
  [
    'content that still carries a marker',
    note({ content: 'buy coffee @home' }),
    'Sync note content must not include @group markers',
  ],
  [
    'an update before its creation',
    note({
      createdAt: '2026-01-02T10:00:00.000Z',
      updatedAt: CREATED,
    }),
    'updatedAt cannot be before createdAt',
  ],
  ['a malformed date', note({ createdAt: 'yesterday' }), 'createdAt'],
  ['an id that is not a UUID', note({ id: 'note-1' }), 'id'],
];

let app: INestApplication;
let prisma: PrismaService;
let agent: ReturnType<typeof request.agent>;

beforeAll(async () => {
  ({ app, prisma } = await createTestApp());
});

beforeEach(async () => {
  await truncateAll(prisma);
  agent = await signedInAgent(app);
});

afterAll(async () => {
  await app.close();
});

function messageOf(body: unknown): string {
  const message = (body as { message?: unknown }).message;
  if (typeof message === 'string') {
    return message;
  }
  return Array.isArray(message)
    ? message
        .filter((entry): entry is string => typeof entry === 'string')
        .join(' ')
    : '';
}

describe('sync note validation', () => {
  it.each(invalidNotes)('rejects %s', async (_label, payload, expected) => {
    const response = await push(agent, [payload]).expect(400);

    expect(messageOf(response.body)).toContain(expected);
  });
});

describe('sync payload validation', () => {
  it('rejects duplicate ids in one payload', async () => {
    const response = await push(agent, [
      note({ id: id(1), content: 'first' }),
      note({ id: id(1), content: 'second' }),
    ]).expect(400);

    expect(response.body.message).toBe('Duplicate note id in sync payload');
  });

  it('rejects a malformed request body', async () => {
    await agent.post('/sync').send({}).expect(400);
    await agent.post('/sync').send({ notes: 'nope' }).expect(400);
  });

  it('does not write anything when a payload is rejected', async () => {
    await push(agent, [note({ content: 'x'.repeat(10_001) })]).expect(400);

    const response = await agent.get('/sync').expect(200);
    expect(response.body).toEqual({ revision: 0, notes: [] });
  });
});
