// Set env vars BEFORE importing AppModule
process.env.DATABASE_URL ??=
  'postgresql://taskflow:taskflow@localhost:5432/taskflow';
process.env.JWT_SECRET ??= 'test-secret-at-least-16-chars';
process.env.JWT_EXPIRES_IN ??= '7d';
process.env.FRONTEND_ORIGIN ??= 'http://localhost:3000';

import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/health — returns status ok when db is reachable', () => {
    return request(app.getHttpServer())
      .get('/api/health')
      .expect(200)
      .expect({ status: 'ok', db: 'connected' });
  });
});
