import { Injectable, Logger, OnModuleInit } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import * as nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";

export interface MailOptions {
  to: string;
  subject: string;
  text: string;
  html: string;
}

/**
 * @service MailerService
 * @description Configures Nodemailer transporter with SMTP settings and sends emails, logs Ethereal preview URLs for testing.
 */
@Injectable()
export class MailerService implements OnModuleInit {
  private readonly logger = new Logger(MailerService.name);
  private transporter!: Transporter;

  constructor(private readonly config: ConfigService) {}

  onModuleInit(): void {
    this.transporter = nodemailer.createTransport({
      host: this.config.get<string>("SMTP_HOST", "smtp.ethereal.email"),
      port: this.config.get<number>("SMTP_PORT", 587),
      secure: false, // STARTTLS — works with Ethereal and most providers on port 587
      auth: {
        user: this.config.get<string>("SMTP_USER", ""),
        pass: this.config.get<string>("SMTP_PASS", ""),
      },
    });
  }

  async send(opts: MailOptions): Promise<void> {
    const from = this.config.get<string>(
      "SMTP_FROM",
      "TaskFlow <no-reply@taskflow.dev>",
    );

    const info = await this.transporter.sendMail({
      from,
      to: opts.to,
      subject: opts.subject,
      text: opts.text,
      html: opts.html,
    });

    // Ethereal captures the message and returns a preview URL — useful for testing
    const previewUrl = nodemailer.getTestMessageUrl(info);
    if (previewUrl) {
      this.logger.log(`Email preview (Ethereal): ${previewUrl}`);
    } else {
      this.logger.log(
        `Email sent to ${opts.to} — messageId: ${info.messageId as string}`,
      );
    }
  }
}
