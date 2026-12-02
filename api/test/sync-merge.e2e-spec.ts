import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { PrismaService } from '../src/prisma/prisma.service.js';
import { createTestApp, signedInAgent, truncateAll } from './test-app.js';
import {
  CREATED,
  expectPersisted,
  id,
  note,
  push,
  type NoteBody,
} from './sync.steps.js';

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

describe('sync edits', () => {
  it('lets a newer edit win and keeps the original creation date', async () => {
    const original = note({ id: id(1), content: 'buy coffee' });
    await push(agent, [original]).expect(200);

    const response = await push(agent, [
      {
        ...original,
        content: 'buy tea',
        updatedAt: '2026-01-01T12:00:00.000Z',
      },
    ]).expect(200);

    expect(response.body.revision).toBe(2);
    expect(response.body.notes[0]).toMatchObject({
      content: 'buy tea',
      createdAt: CREATED,
      updatedAt: '2026-01-01T12:00:00.000Z',
    });

    await expectPersisted(agent, response.body);
  });

  it('lets an older edit lose to the stored copy', async () => {
    const original = note({
      id: id(1),
      content: 'buy tea',
      updatedAt: '2026-01-01T12:00:00.000Z',
    });
    await push(agent, [original]).expect(200);

    const response = await push(agent, [
      {
        ...original,
        content: 'stale',
        updatedAt: '2026-01-01T11:00:00.000Z',
      },
    ]).expect(200);

    expect(response.body.revision).toBe(1);
    expect(response.body.notes[0].content).toBe('buy tea');
  });

  it('replaces groups as part of an update', async () => {
    const original = note({ id: id(1), groups: ['home', 'work'] });
    await push(agent, [original]).expect(200);

    const response = await push(agent, [
      {
        ...original,
        groups: ['work'],
        updatedAt: '2026-01-01T12:00:00.000Z',
      },
    ]).expect(200);

    expect(response.body.notes[0].groups).toEqual(['work']);

    await expectPersisted(agent, response.body);
  });

  it('accepts a note whose last group was deleted', async () => {
    const response = await push(agent, [
      note({ content: 'orphan', groups: [] }),
    ]).expect(200);

    expect(response.body.notes[0]).toMatchObject({
      content: 'orphan',
      groups: [],
    });
  });
});

describe('sync deletions', () => {
  it('keeps a tombstone when a stale device pushes the live copy back', async () => {
    const original = note({ id: id(1), updatedAt: CREATED });
    await push(agent, [original]).expect(200);
    await push(agent, [
      {
        ...original,
        updatedAt: '2026-01-01T12:00:00.000Z',
        deletedAt: '2026-01-01T12:00:00.000Z',
      },
    ]).expect(200);

    const response = await push(agent, [
      {
        ...original,
        content: 'resurrected',
        updatedAt: '2026-01-01T11:00:00.000Z',
      },
    ]).expect(200);

    expect(response.body.notes[0]).toMatchObject({
      content: 'buy coffee',
      deletedAt: '2026-01-01T12:00:00.000Z',
    });

    await expectPersisted(agent, response.body);
  });

  it('lets a newer edit after a delete bring the note back', async () => {
    const original = note({
      id: id(1),
      updatedAt: '2026-01-01T12:00:00.000Z',
      deletedAt: '2026-01-01T12:00:00.000Z',
    });
    await push(agent, [original]).expect(200);

    const response = await push(agent, [
      {
        ...original,
        content: 'back',
        updatedAt: '2026-01-01T13:00:00.000Z',
        deletedAt: null,
      },
    ]).expect(200);

    expect(response.body.notes[0]).toMatchObject({
      content: 'back',
      deletedAt: null,
    });

    await expectPersisted(agent, response.body);
  });
});

describe('sync across devices', () => {
  it('merges edits made on different devices without losing either one', async () => {
    const shared = note({ id: id(1), content: 'shared' });
    const firstDevice = note({ id: id(2), content: 'first device' });
    await push(agent, [shared, firstDevice]).expect(200);

    const secondDevice = note({ id: id(3), content: 'second device' });
    const response = await push(agent, [
      note({
        id: id(1),
        content: 'shared edited',
        updatedAt: '2026-01-01T12:00:00.000Z',
      }),
      secondDevice,
    ]).expect(200);

    expect(
      response.body.notes.map(({ content }: NoteBody) => content).sort(),
    ).toEqual(['first device', 'second device', 'shared edited']);
  });
});

describe('sync isolation', () => {
  it('keeps each account in its own state', async () => {
    const alice = await signedInAgent(app, 'alice@example.com');
    const bob = await signedInAgent(app, 'bob@example.com');
    const sharedId = id(9);

    await push(alice, [note({ id: sharedId, content: 'alice note' })]).expect(
      200,
    );

    const bobState = await bob.get('/sync').expect(200);
    expect(bobState.body).toEqual({ revision: 0, notes: [] });

    await push(bob, [note({ id: sharedId, content: 'bob note' })]).expect(200);

    const aliceState = await alice.get('/sync').expect(200);
    expect(aliceState.body.notes[0].content).toBe('alice note');
  });
});
