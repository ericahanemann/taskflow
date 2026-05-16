/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-argument */

// Set env vars BEFORE importing AppModule
process.env.DATABASE_URL ??=
  'postgresql://taskflow:taskflow@localhost:5432/taskflow';
process.env.JWT_SECRET ??= 'test-secret-at-least-16-chars';
process.env.JWT_EXPIRES_IN ??= '7d';
process.env.FRONTEND_ORIGIN ??= 'http://localhost:3000';

import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import cookieParser from 'cookie-parser';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

// Helper to extract the token cookie from a Set-Cookie header array
function getTokenCookie(headers: Record<string, unknown>): string | undefined {
  const setCookie = headers['set-cookie'] as string[] | undefined;
  return setCookie?.find((c) => c.startsWith('token='));
}

describe('Auth (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  const TEST_USER = {
    name: 'Ada Lovelace',
    email: 'e2e-test-ada@example.com',
    password: 'securepassword123',
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();

    // Apply the same configuration as main.ts
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    app.use(cookieParser());

    await app.init();

    prisma = moduleFixture.get<PrismaService>(PrismaService);
  });

  afterAll(async () => {
    // Clean up and close
    await prisma.user.deleteMany({ where: { email: TEST_USER.email } });
    await app.close();
  });

  beforeEach(async () => {
    // Start each test with a clean slate for this email
    await prisma.user.deleteMany({ where: { email: TEST_USER.email } });
  });

  // ─── Register ────────────────────────────────────────────────────────────────

  describe('POST /api/auth/register', () => {
    it('201 — creates a user and returns the user without the password field', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send(TEST_USER)
        .expect(201);

      expect(response.body).toMatchObject({
        id: expect.any(String),
        name: TEST_USER.name,
        email: TEST_USER.email,
        createdAt: expect.any(String),
      });

      // The password hash must never appear in any API response
      expect(response.body).not.toHaveProperty('password');
    });

    it('409 — returns Conflict when the email is already registered', async () => {
      // Register once
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send(TEST_USER);

      // Try to register again with the same email
      const response = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ ...TEST_USER, name: 'Someone Else' })
        .expect(409);

      expect(response.body.message).toMatch(/já existe/i);
    });

    it('400 — returns validation errors for invalid data', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ name: 'A', email: 'notanemail', password: 'short' })
        .expect(400);

      // NestJS ValidationPipe returns message as an array of strings
      expect(Array.isArray(response.body.message)).toBe(true);
      expect(response.body.message.length).toBeGreaterThan(0);
    });

    it('400 — rejects a password longer than 72 characters', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ ...TEST_USER, password: 'a'.repeat(73) })
        .expect(400);
    });
  });

  // ─── Login ───────────────────────────────────────────────────────────────────

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      // Register the test user before each login test
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send(TEST_USER);
    });

    it('200 — sets an httpOnly cookie with valid credentials', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: TEST_USER.email, password: TEST_USER.password })
        .expect(200);

      const tokenCookie = getTokenCookie(response.headers);

      expect(tokenCookie).toBeDefined();
      expect(tokenCookie).toContain('HttpOnly');
      expect(tokenCookie).toContain('Path=/');
      // The cookie value must not be empty
      expect(tokenCookie).not.toMatch(/^token=;/);
    });

    it('200 — returns the user without the password field', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: TEST_USER.email, password: TEST_USER.password })
        .expect(200);

      expect(response.body).toMatchObject({ email: TEST_USER.email });
      expect(response.body).not.toHaveProperty('password');
    });

    it('401 — rejects a wrong password', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: TEST_USER.email, password: 'wrongpassword' })
        .expect(401);

      // Generic message — does not reveal whether email or password was wrong
      expect(response.body.message).toMatch(/email ou senha inválidos/i);
    });

    it('401 — rejects a non-existent email', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: 'ghost@example.com', password: 'anypassword' })
        .expect(401);
    });
  });

  // ─── Me ──────────────────────────────────────────────────────────────────────

  describe('GET /api/auth/me', () => {
    it('401 — rejects requests without a cookie', async () => {
      await request(app.getHttpServer()).get('/api/auth/me').expect(401);
    });

    it('200 — returns the current user when a valid cookie is present', async () => {
      // Register and login to obtain a valid session cookie
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send(TEST_USER);

      const loginRes = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: TEST_USER.email, password: TEST_USER.password });

      const cookie = loginRes.headers['set-cookie'][0];

      const response = await request(app.getHttpServer())
        .get('/api/auth/me')
        .set('Cookie', cookie)
        .expect(200);

      expect(response.body).toMatchObject({
        email: TEST_USER.email,
        name: TEST_USER.name,
      });
      expect(response.body).not.toHaveProperty('password');
    });
  });

  // ─── Logout ──────────────────────────────────────────────────────────────────

  describe('POST /api/auth/logout', () => {
    it('200 — clears the token cookie (Max-Age=0)', async () => {
      // Setup: full register + login flow
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send(TEST_USER);

      const loginRes = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: TEST_USER.email, password: TEST_USER.password });

      const cookie = loginRes.headers['set-cookie'][0];

      const logoutRes = await request(app.getHttpServer())
        .post('/api/auth/logout')
        .set('Cookie', cookie)
        .expect(200);

      // Express clearCookie sets the value to empty and Expires to epoch (1970)
      // so the browser discards it immediately — Max-Age=0 is not used
      const clearedCookie = getTokenCookie(logoutRes.headers);
      expect(clearedCookie).toMatch(/^token=;/);
      expect(clearedCookie).toMatch(/Expires=Thu, 01 Jan 1970/i);
    });

    it('401 — /me returns Unauthorized after the cookie is cleared', async () => {
      // This verifies the full logout → protected route sequence
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send(TEST_USER);

      const loginRes = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: TEST_USER.email, password: TEST_USER.password });

      const cookie = loginRes.headers['set-cookie'][0];

      // Logout
      await request(app.getHttpServer())
        .post('/api/auth/logout')
        .set('Cookie', cookie);

      // After clearCookie, the browser discards it — simulate by sending no cookie.
      await request(app.getHttpServer()).get('/api/auth/me').expect(401);
    });
  });
});
