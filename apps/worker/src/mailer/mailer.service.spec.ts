import { Test, TestingModule } from "@nestjs/testing";
import { ConfigService } from "@nestjs/config";
import * as nodemailer from "nodemailer";
import { MailerService } from "./mailer.service";

jest.mock("nodemailer");

const mockSendMail = jest.fn();
const mockTransporter = { sendMail: mockSendMail };

describe("MailerService", () => {
  let service: MailerService;

  beforeEach(async () => {
    (nodemailer.createTransport as jest.Mock).mockReturnValue(mockTransporter);
    (nodemailer.getTestMessageUrl as jest.Mock).mockReturnValue(null);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MailerService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string, fallback?: unknown) => {
              const cfg: Record<string, unknown> = {
                SMTP_HOST: "smtp.ethereal.email",
                SMTP_PORT: 587,
                SMTP_USER: "test-user",
                SMTP_PASS: "test-pass",
                SMTP_FROM: "TaskFlow <no-reply@taskflow.dev>",
              };
              return cfg[key] ?? fallback;
            }),
          },
        },
      ],
    }).compile();

    service = module.get<MailerService>(MailerService);
    service.onModuleInit();
    jest.clearAllMocks();
    (nodemailer.getTestMessageUrl as jest.Mock).mockReturnValue(null);
  });

  it("creates a nodemailer transporter on module init", () => {
    service.onModuleInit();
    expect(nodemailer.createTransport).toHaveBeenCalledWith(
      expect.objectContaining({ host: "smtp.ethereal.email", port: 587 }),
    );
  });

  it("calls sendMail with the correct recipients and content", async () => {
    mockSendMail.mockResolvedValue({ messageId: "<abc@test>" });

    await service.send({
      to: "bob@example.com",
      subject: "Hello",
      text: "Plain text",
      html: "<p>HTML</p>",
    });

    expect(mockSendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        from: "TaskFlow <no-reply@taskflow.dev>",
        to: "bob@example.com",
        subject: "Hello",
        text: "Plain text",
        html: "<p>HTML</p>",
      }),
    );
  });

  it("propagates SMTP errors to the caller", async () => {
    mockSendMail.mockRejectedValue(new Error("SMTP connection refused"));

    await expect(
      service.send({
        to: "bob@example.com",
        subject: "Hello",
        text: "text",
        html: "<p>html</p>",
      }),
    ).rejects.toThrow("SMTP connection refused");
  });
});
