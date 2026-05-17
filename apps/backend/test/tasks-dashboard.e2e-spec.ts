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

function getTokenCookie(headers: Record<string, unknown>): string {
  const setCookie = headers['set-cookie'] as string[] | undefined;
  const cookie = setCookie?.find((value) => value.startsWith('token='));

  if (!cookie) {
    throw new Error('Token cookie not found in response headers');
  }

  return cookie;
}

describe('Tasks and Dashboard (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  const USER_A = {
    name: 'Grace Hopper',
    email: 'e2e-user-a@example.com',
    password: 'securepassword123',
  };

  const USER_B = {
    name: 'Alan Turing',
    email: 'e2e-user-b@example.com',
    password: 'securepassword123',
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();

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
    await cleanupTestUsers();
    await app.close();
  });

  beforeEach(async () => {
    await cleanupTestUsers();
  });

  async function cleanupTestUsers() {
    const users = await prisma.user.findMany({
      where: {
        email: { in: [USER_A.email, USER_B.email] },
      },
      select: { id: true },
    });

    if (!users.length) {
      return;
    }

    const userIds = users.map((user) => user.id);

    const tasks = await prisma.task.findMany({
      where: {
        createdById: { in: userIds },
      },
      select: { id: true },
    });

    const taskIds = tasks.map((task) => task.id);

    if (taskIds.length) {
      await prisma.taskHistory.deleteMany({
        where: {
          taskId: { in: taskIds },
        },
      });

      await prisma.task.deleteMany({
        where: {
          id: { in: taskIds },
        },
      });
    }

    await prisma.user.deleteMany({
      where: {
        id: { in: userIds },
      },
    });
  }

  async function registerAndGetCookie(user: {
    name: string;
    email: string;
    password: string;
  }) {
    const response = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send(user)
      .expect(201);

    return getTokenCookie(response.headers);
  }

  describe('Authentication guard behavior', () => {
    it('401 — rejects protected tasks endpoint without cookie', async () => {
      await request(app.getHttpServer()).get('/api/tasks').expect(401);
    });

    it('401 — rejects dashboard metrics endpoint without cookie', async () => {
      await request(app.getHttpServer())
        .get('/api/dashboard/metrics')
        .expect(401);
    });
  });

  describe('Tasks endpoint flow', () => {
    it('happy path — create, list, update, change status, read history, delete', async () => {
      const cookie = await registerAndGetCookie(USER_A);

      const dueDate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

      const createdTaskResponse = await request(app.getHttpServer())
        .post('/api/tasks')
        .set('Cookie', cookie)
        .send({
          title: 'Prepare release notes',
          priority: 'HIGH',
          dueDate,
        })
        .expect(201);

      expect(createdTaskResponse.body).toMatchObject({
        id: expect.any(String),
        title: 'Prepare release notes',
        status: 'TODO',
        priority: 'HIGH',
      });

      const taskId = createdTaskResponse.body.id as string;

      const listResponse = await request(app.getHttpServer())
        .get('/api/tasks')
        .set('Cookie', cookie)
        .expect(200);

      expect(listResponse.body.meta.total).toBe(1);
      expect(listResponse.body.data[0].id).toBe(taskId);

      await request(app.getHttpServer())
        .patch(`/api/tasks/${taskId}`)
        .set('Cookie', cookie)
        .send({
          title: 'Prepare final release notes',
          description: 'Include features and bug fixes',
        })
        .expect(200);

      await request(app.getHttpServer())
        .patch(`/api/tasks/${taskId}/status`)
        .set('Cookie', cookie)
        .send({ status: 'IN_PROGRESS' })
        .expect(200);

      // Same status should not create a duplicate history row
      await request(app.getHttpServer())
        .patch(`/api/tasks/${taskId}/status`)
        .set('Cookie', cookie)
        .send({ status: 'IN_PROGRESS' })
        .expect(200);

      const historyResponse = await request(app.getHttpServer())
        .get(`/api/tasks/${taskId}/history`)
        .set('Cookie', cookie)
        .expect(200);

      expect(historyResponse.body.meta.total).toBe(1);
      expect(historyResponse.body.data[0]).toMatchObject({
        fromStatus: 'TODO',
        toStatus: 'IN_PROGRESS',
      });

      await request(app.getHttpServer())
        .delete(`/api/tasks/${taskId}`)
        .set('Cookie', cookie)
        .expect(200);

      const listAfterDeleteResponse = await request(app.getHttpServer())
        .get('/api/tasks')
        .set('Cookie', cookie)
        .expect(200);

      expect(listAfterDeleteResponse.body.meta.total).toBe(0);
    });

    it('400 — rejects invalid payloads', async () => {
      const cookie = await registerAndGetCookie(USER_A);

      const createResponse = await request(app.getHttpServer())
        .post('/api/tasks')
        .set('Cookie', cookie)
        .send({ title: 'Task for invalid payload test' })
        .expect(201);

      const taskId = createResponse.body.id as string;

      await request(app.getHttpServer())
        .patch(`/api/tasks/${taskId}`)
        .set('Cookie', cookie)
        .send({ status: 'DONE' })
        .expect(400);

      await request(app.getHttpServer())
        .patch(`/api/tasks/${taskId}/status`)
        .set('Cookie', cookie)
        .send({ status: 'NOT_A_STATUS' })
        .expect(400);

      await request(app.getHttpServer())
        .post('/api/tasks')
        .set('Cookie', cookie)
        .send({ title: 'Task with invalid due date', dueDate: 'not-a-date' })
        .expect(400);
    });

    it('404 — rejects cross-user updates/deletes/history reads', async () => {
      const cookieA = await registerAndGetCookie(USER_A);
      const cookieB = await registerAndGetCookie(USER_B);

      const createResponse = await request(app.getHttpServer())
        .post('/api/tasks')
        .set('Cookie', cookieA)
        .send({ title: 'Private task from user A' })
        .expect(201);

      const taskId = createResponse.body.id as string;

      await request(app.getHttpServer())
        .patch(`/api/tasks/${taskId}`)
        .set('Cookie', cookieB)
        .send({ title: 'Malicious update attempt' })
        .expect(404);

      await request(app.getHttpServer())
        .delete(`/api/tasks/${taskId}`)
        .set('Cookie', cookieB)
        .expect(404);

      await request(app.getHttpServer())
        .get(`/api/tasks/${taskId}/history`)
        .set('Cookie', cookieB)
        .expect(404);
    });

    it('supports tags on create and update', async () => {
      const cookie = await registerAndGetCookie(USER_A);

      const createResponse = await request(app.getHttpServer())
        .post('/api/tasks')
        .set('Cookie', cookie)
        .send({
          title: 'Tagged task',
          tags: ['frontend', 'Urgente', 'frontend'],
        })
        .expect(201);

      expect(createResponse.body.tags).toEqual(['frontend', 'urgente']);

      const taskId = createResponse.body.id as string;

      const updateResponse = await request(app.getHttpServer())
        .patch(`/api/tasks/${taskId}`)
        .set('Cookie', cookie)
        .send({
          tags: ['backend', 'api'],
        })
        .expect(200);

      expect(updateResponse.body.tags).toEqual(['backend', 'api']);

      const filteredListResponse = await request(app.getHttpServer())
        .get('/api/tasks')
        .set('Cookie', cookie)
        .query({ tag: 'backend' })
        .expect(200);

      expect(filteredListResponse.body.meta.total).toBe(1);
      expect(filteredListResponse.body.data[0].id).toBe(taskId);
    });

    it('supports attachment upload/list/download/delete lifecycle', async () => {
      const cookie = await registerAndGetCookie(USER_A);

      const createResponse = await request(app.getHttpServer())
        .post('/api/tasks')
        .set('Cookie', cookie)
        .send({ title: 'Task with attachment' })
        .expect(201);

      const taskId = createResponse.body.id as string;

      const uploadResponse = await request(app.getHttpServer())
        .post(`/api/tasks/${taskId}/attachments`)
        .set('Cookie', cookie)
        .attach('file', Buffer.from('contract'), {
          filename: 'contract.txt',
          contentType: 'text/plain',
        })
        .expect(201);

      expect(uploadResponse.body).toMatchObject({
        id: expect.any(String),
        taskId,
        originalName: 'contract.txt',
      });

      const attachmentId = uploadResponse.body.id as string;

      const listResponse = await request(app.getHttpServer())
        .get(`/api/tasks/${taskId}/attachments`)
        .set('Cookie', cookie)
        .expect(200);

      expect(listResponse.body).toHaveLength(1);
      expect(listResponse.body[0].id).toBe(attachmentId);

      const downloadResponse = await request(app.getHttpServer())
        .get(`/api/tasks/${taskId}/attachments/${attachmentId}/download`)
        .set('Cookie', cookie)
        .expect(200);

      expect(downloadResponse.headers['content-type']).toContain('text/plain');

      await request(app.getHttpServer())
        .delete(`/api/tasks/${taskId}/attachments/${attachmentId}`)
        .set('Cookie', cookie)
        .expect(200);

      const listAfterDeleteResponse = await request(app.getHttpServer())
        .get(`/api/tasks/${taskId}/attachments`)
        .set('Cookie', cookie)
        .expect(200);

      expect(listAfterDeleteResponse.body).toHaveLength(0);
    });
  });

  describe('Users endpoint flow', () => {
    it('lists users for assignee selection', async () => {
      const cookieA = await registerAndGetCookie(USER_A);
      await registerAndGetCookie(USER_B);

      const response = await request(app.getHttpServer())
        .get('/api/users')
        .set('Cookie', cookieA)
        .query({ search: 'alan' })
        .expect(200);

      expect(response.body.meta.total).toBe(1);
      expect(response.body.data[0]).toMatchObject({
        name: USER_B.name,
        email: USER_B.email,
      });
      expect(response.body.data[0].password).toBeUndefined();
    });
  });

  describe('Dashboard endpoint flow', () => {
    it('returns metrics with date filters and default window support', async () => {
      const cookie = await registerAndGetCookie(USER_A);

      const pastDueDate = new Date(
        Date.now() - 24 * 60 * 60 * 1000,
      ).toISOString();

      const firstTask = await request(app.getHttpServer())
        .post('/api/tasks')
        .set('Cookie', cookie)
        .send({
          title: 'Completed task',
          dueDate: pastDueDate,
        })
        .expect(201);

      const secondTask = await request(app.getHttpServer())
        .post('/api/tasks')
        .set('Cookie', cookie)
        .send({
          title: 'Overdue task',
          status: 'IN_PROGRESS',
          dueDate: pastDueDate,
        })
        .expect(201);

      await request(app.getHttpServer())
        .patch(`/api/tasks/${firstTask.body.id}/status`)
        .set('Cookie', cookie)
        .send({ status: 'DONE' })
        .expect(200);

      const from = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      const to = new Date().toISOString();

      const response = await request(app.getHttpServer())
        .get('/api/dashboard/metrics')
        .set('Cookie', cookie)
        .query({ from, to })
        .expect(200);

      expect(response.body).toMatchObject({
        cardsByStatus: expect.any(Array),
        tasksByAssignee: expect.any(Array),
        overdueCount: expect.any(Number),
        completionSeriesOverTime: expect.any(Array),
      });

      const metrics = response.body as {
        cardsByStatus: Array<{ status: string; count: number }>;
        tasksByAssignee: Array<{ assigneeId: string | null; count: number }>;
        overdueCount: number;
        completionSeriesOverTime: Array<{ date: string; count: number }>;
      };

      const doneCard = metrics.cardsByStatus.find(
        (entry): boolean => entry.status === 'DONE',
      );
      expect(doneCard?.count).toBeGreaterThanOrEqual(1);
      expect(metrics.overdueCount).toBeGreaterThanOrEqual(1);

      // Default range support
      await request(app.getHttpServer())
        .get('/api/dashboard/metrics')
        .set('Cookie', cookie)
        .expect(200);

      // The second task remains non-done and overdue
      expect(secondTask.body.status).toBe('IN_PROGRESS');
    });

    it('400 — rejects invalid date ranges', async () => {
      const cookie = await registerAndGetCookie(USER_A);

      await request(app.getHttpServer())
        .get('/api/dashboard/metrics')
        .set('Cookie', cookie)
        .query({
          from: '2026-06-01T00:00:00.000Z',
          to: '2026-05-01T00:00:00.000Z',
        })
        .expect(400);
    });
  });
});
