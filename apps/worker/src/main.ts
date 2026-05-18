import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { WorkerModule } from "./worker.module";

async function bootstrap() {
  const logger = new Logger("WorkerBootstrap");

  const app = await NestFactory.createApplicationContext(WorkerModule, {
    logger: ["log", "warn", "error", "debug"],
  });

  await app.init();
  logger.log("Worker started and listening for jobs from BullMQ queue...");

  // Graceful shutdown — lets BullMQ finish in-flight jobs before exiting
  const shutdown = async (signal: string) => {
    console.log(`Received ${signal}. Shutting down worker…`);
    await app.close();
    process.exit(0);
  };

  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));
}

void bootstrap();
