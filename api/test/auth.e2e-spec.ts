import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { PrismaService } from '../src/prisma/prisma.service.js';
import { DEMO_USER, seedDemoUser } from './demo-account.steps.js';
import { createTestApp, truncateAll } from './test-app.js';

let app: INestApplication;
let prisma: PrismaService;

beforeAll(async () => {
  ({ app, prisma } = await createTestApp());
});

beforeEach(async () => {
  await truncateAll(prisma);
});

afterAll(async () => {
  await app.close();
});

describe('signing up', () => {
  it('creates the account and returns it without the password hash', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/sign-up')
      .send({ email: 'ana@example.com', password: 'correct horse battery' })
      .expect(201);

    expect(response.body).toEqual({
      id: expect.any(String),
      email: 'ana@example.com',
      isDemo: false,
    });
  });
});

describe('reading the current session', () => {
  it('returns no user when the browser is not signed in', async () => {
    const response = await request(app.getHttpServer())
      .get('/auth/me')
      .expect(200);

    expect(response.body).toEqual({ user: null });
  });

  it('returns the signed-in user', async () => {
    const agent = request.agent(app.getHttpServer());
    const created = await agent
      .post('/auth/sign-up')
      .send({ email: 'ana@example.com', password: 'correct horse battery' })
      .expect(201);

    const response = await agent.get('/auth/me').expect(200);

    expect(response.body).toEqual({ user: created.body });
  });
});

describe('rejecting invalid credentials', () => {
  it('rejects an unknown email with the same message as a wrong password', async () => {
    await request(app.getHttpServer())
      .post('/auth/sign-up')
      .send({ email: 'ana@example.com', password: 'correct horse battery' })
      .expect(201);

    for (const body of [
      { email: 'ana@example.com', password: 'wrong password' },
      { email: 'unknown@example.com', password: 'correct horse battery' },
    ]) {
      const response = await request(app.getHttpServer())
        .post('/auth/sign-in')
        .send(body)
        .expect(401);

      expect(response.body.message).toBe('Invalid email or password');
    }
  });

  it('rejects an invalid sign-up payload', async () => {
    await request(app.getHttpServer())
      .post('/auth/sign-up')
      .send({ email: 'not-an-email', password: 'correct horse battery' })
      .expect(400);

    await request(app.getHttpServer())
      .post('/auth/sign-up')
      .send({ email: 'ana@example.com', password: 'too short' })
      .expect(400);
  });

  it('rejects an email that is already registered, ignoring case', async () => {
    await request(app.getHttpServer())
      .post('/auth/sign-up')
      .send({ email: 'ana@example.com', password: 'correct horse battery' })
      .expect(201);

    const response = await request(app.getHttpServer())
      .post('/auth/sign-up')
      .send({ email: 'Ana@Example.com', password: 'correct horse battery' })
      .expect(409);

    expect(response.body.message).toBe('Email already registered');
  });
});

describe('slowing down repeated failures', () => {
  it('blocks an account after five wrong passwords', async () => {
    const email = 'backoff@example.com';
    await request(app.getHttpServer())
      .post('/auth/sign-up')
      .send({ email, password: 'correct horse battery' })
      .expect(201);

    for (let attempt = 0; attempt < 5; attempt += 1) {
      await request(app.getHttpServer())
        .post('/auth/sign-in')
        .send({ email, password: 'wrong password' })
        .expect(401);
    }

    const blocked = await request(app.getHttpServer())
      .post('/auth/sign-in')
      .send({ email, password: 'correct horse battery' })
      .expect(429);

    expect(blocked.headers['retry-after']).toBeDefined();
    expect(blocked.body.message).toBe(
      'Too many sign-in attempts. Try again later.',
    );
  });

  it('clears the counter after a successful sign-in', async () => {
    const email = 'backoff-reset@example.com';
    await request(app.getHttpServer())
      .post('/auth/sign-up')
      .send({ email, password: 'correct horse battery' })
      .expect(201);

    for (let attempt = 0; attempt < 4; attempt += 1) {
      await request(app.getHttpServer())
        .post('/auth/sign-in')
        .send({ email, password: 'wrong password' })
        .expect(401);
    }

    await request(app.getHttpServer())
      .post('/auth/sign-in')
      .send({ email, password: 'correct horse battery' })
      .expect(200);

    for (let attempt = 0; attempt < 4; attempt += 1) {
      await request(app.getHttpServer())
        .post('/auth/sign-in')
        .send({ email, password: 'wrong password' })
        .expect(401);
    }

    await request(app.getHttpServer())
      .post('/auth/sign-in')
      .send({ email, password: 'correct horse battery' })
      .expect(200);
  });
});

describe('signing out', () => {
  it('ends the session', async () => {
    const agent = request.agent(app.getHttpServer());
    await agent
      .post('/auth/sign-up')
      .send({ email: 'ana@example.com', password: 'correct horse battery' })
      .expect(201);

    await agent.post('/auth/sign-out').expect(204);

    const response = await agent.get('/auth/me').expect(200);
    expect(response.body).toEqual({ user: null });
  });
});

describe('protecting the app routes', () => {
  it('refuses notes without a session', async () => {
    await request(app.getHttpServer()).get('/notes').expect(401);
  });

  it('serves notes to a signed-in browser', async () => {
    const agent = request.agent(app.getHttpServer());
    await agent
      .post('/auth/sign-up')
      .send({ email: 'ana@example.com', password: 'correct horse battery' })
      .expect(201);

    await agent
      .post('/notes')
      .send({ content: 'buy coffee @home' })
      .expect(201);
  });
});

describe('deleting the account', () => {
  it('refuses an anonymous caller', async () => {
    await request(app.getHttpServer()).delete('/auth/account').expect(401);
  });

  it('removes the account with its notes and groups, and ends the session', async () => {
    const agent = request.agent(app.getHttpServer());
    await agent
      .post('/auth/sign-up')
      .send({ email: 'ana@example.com', password: 'correct horse battery' })
      .expect(201);
    await agent
      .post('/notes')
      .send({ content: 'buy coffee @home' })
      .expect(201);

    const { body } = await agent.get('/auth/me').expect(200);
    const userId = body.user.id as string;

    await agent.delete('/auth/account').expect(204);

    expect(await prisma.user.findUnique({ where: { id: userId } })).toBeNull();
    expect(await prisma.note.findMany({ where: { userId } })).toEqual([]);
    expect(await prisma.group.findMany({ where: { userId } })).toEqual([]);

    const response = await agent.get('/auth/me').expect(200);
    expect(response.body).toEqual({ user: null });
  });

  it('ends every session of the account, not just the current one', async () => {
    const first = request.agent(app.getHttpServer());
    await first
      .post('/auth/sign-up')
      .send({ email: 'ana@example.com', password: 'correct horse battery' })
      .expect(201);

    const second = request.agent(app.getHttpServer());
    await second
      .post('/auth/sign-in')
      .send({ email: 'ana@example.com', password: 'correct horse battery' })
      .expect(200);

    await first.delete('/auth/account').expect(204);

    const response = await second.get('/auth/me').expect(200);
    expect(response.body).toEqual({ user: null });
  });

  it('refuses to delete the demo account', async () => {
    await seedDemoUser({ app, prisma });

    const agent = request.agent(app.getHttpServer());
    await agent.post('/auth/demo').expect(200);

    const response = await agent.delete('/auth/account').expect(403);
    expect(response.body.message).toBe('The demo account cannot be deleted');

    expect(
      await prisma.user.findUnique({ where: { id: DEMO_USER.id } }),
    ).not.toBeNull();
  });
});

describe('signing in', () => {
  it('returns the user and keeps the browser signed in', async () => {
    const agent = request.agent(app.getHttpServer());
    const created = await agent
      .post('/auth/sign-up')
      .send({ email: 'ana@example.com', password: 'correct horse battery' })
      .expect(201);

    const response = await agent
      .post('/auth/sign-in')
      .send({ email: 'ana@example.com', password: 'correct horse battery' })
      .expect(200);

    expect(response.body).toEqual({
      user: {
        id: created.body.id,
        email: 'ana@example.com',
        isDemo: false,
      },
      mfaRequired: false,
    });
  });

  it('matches the email regardless of case and surrounding spaces', async () => {
    await request(app.getHttpServer())
      .post('/auth/sign-up')
      .send({ email: 'ana@example.com', password: 'correct horse battery' })
      .expect(201);

    const response = await request(app.getHttpServer())
      .post('/auth/sign-in')
      .send({
        email: '  Ana@Example.com  ',
        password: 'correct horse battery',
      })
      .expect(200);

    expect(response.body.user.email).toBe('ana@example.com');
  });
});
