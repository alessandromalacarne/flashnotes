import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { PrismaService } from '../src/prisma/prisma.service.js';
import {
  enterDemo,
  seedDemoUser,
  visitor,
  type DemoWorld,
} from './demo-account.steps.js';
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

describe('sync access', () => {
  it('requires a session for reads and writes', async () => {
    const anonymous = request(app.getHttpServer());

    await anonymous.get('/sync').expect(401);
    await anonymous.post('/sync').send({ notes: [] }).expect(401);
  });

  it('refuses demo accounts because their notes stay local', async () => {
    const world: DemoWorld = { app, prisma };
    await seedDemoUser(world);
    const demo = visitor(world);
    await enterDemo(world, demo).expect(200);

    const read = await demo.get('/sync').expect(403);
    expect(read.body.message).toBe('Demo accounts do not sync');

    const write = await demo
      .post('/sync')
      .send({ notes: [note()] })
      .expect(403);
    expect(write.body.message).toBe('Demo accounts do not sync');
  });
});

describe('sync state', () => {
  it('starts empty for a new account', async () => {
    const response = await agent.get('/sync').expect(200);

    expect(response.body).toEqual({ revision: 0, notes: [] });
  });

  it('stores notes and returns them newest first', async () => {
    const older = note({
      id: id(1),
      content: 'older',
      createdAt: '2026-01-01T09:00:00.000Z',
      updatedAt: '2026-01-01T09:00:00.000Z',
    });
    const newer = note({
      id: id(2),
      content: 'newer',
      createdAt: '2026-01-01T11:00:00.000Z',
      updatedAt: '2026-01-01T11:00:00.000Z',
    });

    const response = await push(agent, [older, newer]).expect(200);

    expect(response.body.revision).toBe(1);
    expect(response.body.notes).toEqual([newer, older]);

    const read = await agent.get('/sync').expect(200);
    expect(read.body).toEqual(response.body);
  });
});

describe('sync note normalization', () => {
  it('round-trips a group name whose lowercase form carries a combining mark', async () => {
    const pushed = note({ groups: ['i\u0307stanbul'] });

    const response = await push(agent, [pushed]).expect(200);

    expect(response.body.notes[0].groups).toEqual(['i\u0307stanbul']);
    await expectPersisted(agent, response.body);
  });

  it('stores a decomposed group name in NFC', async () => {
    const pushed = note({ groups: ['cafe\u0301'] });

    const response = await push(agent, [pushed]).expect(200);

    expect(response.body.notes[0].groups).toEqual(['caf\u00e9']);
    await expectPersisted(agent, response.body);
  });
});

describe('sync ordering and revision', () => {
  it('orders notes created at the same time by id descending', async () => {
    const response = await push(agent, [
      note({ id: id(1) }),
      note({ id: id(2) }),
    ]).expect(200);

    expect(response.body.notes.map(({ id }: NoteBody) => id)).toEqual([
      id(2),
      id(1),
    ]);
  });

  it('does not bump the revision when a push changes nothing', async () => {
    const payload = note({ createdAt: CREATED });

    const first = await push(agent, [payload]).expect(200);
    const second = await push(agent, [payload]).expect(200);

    expect(second.body).toEqual(first.body);
    expect(second.body.revision).toBe(1);
  });
});

describe('sync payload size', () => {
  it('accepts a body larger than the default 100kb parser limit', async () => {
    const content = 'x'.repeat(6_000);
    const notes = Array.from({ length: 20 }, (_, index) =>
      note({ id: id(index + 1), content }),
    );

    const response = await push(agent, notes).expect(200);

    expect(response.body.notes).toHaveLength(20);
  });

  it('caps how many notes one push may carry', async () => {
    const notes = Array.from({ length: 501 }, (_, index) =>
      note({ id: id(index + 1), content: 'note' }),
    );

    await push(agent, notes).expect(400);
  });

  it('keeps the default limit on routes that are not sync', async () => {
    const oversized = {
      email: `${'x'.repeat(150_000)}@example.com`,
      password: 'correct horse battery',
    };

    await request(app.getHttpServer())
      .post('/auth/sign-up')
      .send(oversized)
      .expect(413);
  });
});
