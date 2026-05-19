import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { BullModule } from "@nestjs/bullmq";
import { MailerModule } from "./mailer/mailer.module";
import { NotificationsProcessorModule } from "./notifications/notifications-processor.module";

function requireStringEnv(env: NodeJS.ProcessEnv, key: string): string {
  const value = env[key];
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value.trim();
}

function parsePortEnv(raw: string, key: string): number {
  const port = Number(raw);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid port for ${key}: ${raw}`);
  }
  return port;
}

function validateWorkerEnv(env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const redisHost = requireStringEnv(env, "REDIS_HOST");
  const redisPort = parsePortEnv(env.REDIS_PORT ?? "6379", "REDIS_PORT");
  const smtpHost = requireStringEnv(env, "SMTP_HOST");
  const smtpPort = parsePortEnv(env.SMTP_PORT ?? "587", "SMTP_PORT");
  const smtpUser = requireStringEnv(env, "SMTP_USER");
  const smtpPass = requireStringEnv(env, "SMTP_PASS");
  const smtpFrom = requireStringEnv(env, "SMTP_FROM");

  return {
    ...env,
    REDIS_HOST: redisHost,
    REDIS_PORT: String(redisPort),
    SMTP_HOST: smtpHost,
    SMTP_PORT: String(smtpPort),
    SMTP_USER: smtpUser,
    SMTP_PASS: smtpPass,
    SMTP_FROM: smtpFrom,
  };
}

/**
 * @module WorkerModule
 * @description Worker application module that connects to BullMQ notifications queue and processes email jobs via NotificationsProcessor.
 */
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ["../../.env", ".env"],
      validate: validateWorkerEnv,
    }),
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: {
          host: config.getOrThrow<string>("REDIS_HOST"),
          port: Number(config.getOrThrow<string>("REDIS_PORT")),
        },
      }),
    }),
    MailerModule,
    NotificationsProcessorModule,
  ],
})
export class WorkerModule {}
