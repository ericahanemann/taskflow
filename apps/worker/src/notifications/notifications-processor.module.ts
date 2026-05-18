import { Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { MailerModule } from "../mailer/mailer.module";
import { NotificationsProcessor } from "./notifications.processor";

@Module({
  imports: [BullModule.registerQueue({ name: "notifications" }), MailerModule],
  providers: [NotificationsProcessor],
})
export class NotificationsProcessorModule {}
