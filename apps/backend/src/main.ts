import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';
import cookieParser from 'cookie-parser';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);
  const frontendOrigin = configService.getOrThrow<string>('FRONTEND_ORIGIN');
  const port = configService.get<number>('PORT') ?? 3001;

  app.setGlobalPrefix('api');

  app.use(helmet());

  app.use(cookieParser());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  app.enableCors({
    origin: frontendOrigin,
    credentials: true,
  });

  const swaggerConfig = new DocumentBuilder()
    .setTitle('TaskFlow API')
    .setDescription(
      'TaskFlow REST API for task management with kanban board, dashboard metrics, and team collaboration features. ' +
        'Authentication via httpOnly JWT cookies. Hybrid board model shows tasks created by or assigned to user.',
    )
    .setVersion('1.0')
    .setContact(
      'TaskFlow Team',
      'https://github.com/taskflow',
      'support@taskflow.dev',
    )
    .addCookieAuth(
      'token',
      {
        type: 'apiKey',
        in: 'cookie',
        name: 'token',
        description:
          'JWT token stored in httpOnly cookie (automatically sent by browser)',
      },
      'token',
    )
    .addTag('Auth', 'User authentication and session management')
    .addTag('Tasks', 'Task CRUD operations, status tracking, and attachments')
    .addTag('Dashboard', 'Analytics and metrics aggregation')
    .addTag('Users', 'User listing for assignee selection')
    .build();

  const swaggerDocument = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, swaggerDocument, {
    customSiteTitle: 'TaskFlow API Documentation',
    customfavIcon: '/favicon.ico',
    customCss: '.swagger-ui .topbar { display: none }',
  });

  await app.listen(port);
}
void bootstrap();
