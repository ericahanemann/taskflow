import { Test, TestingModule } from "@nestjs/testing";
import { MailerService } from "../mailer/mailer.service";
import { NotificationsProcessor } from "./notifications.processor";
import {
  TaskAssignedPayload,
  TaskDueSoonPayload,
  TaskStatusChangedPayload,
} from "./notification.types";

const mockMailer = {
  send: jest.fn(),
};

function makeJob<T>(name: string, data: T) {
  return { id: "job-1", name, data } as unknown as import("bullmq").Job<T>;
}

describe("NotificationsProcessor", () => {
  let processor: NotificationsProcessor;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationsProcessor,
        { provide: MailerService, useValue: mockMailer },
      ],
    }).compile();

    processor = module.get<NotificationsProcessor>(NotificationsProcessor);
    jest.clearAllMocks();
  });

  describe("task.assigned", () => {
    const payload: TaskAssignedPayload = {
      taskId: "task-1",
      taskTitle: "Fix auth bug",
      assigneeId: "user-2",
      assigneeEmail: "bob@example.com",
      assigneeName: "Bob",
      assignedByName: "Alice",
    };

    it("sends email to the assignee", async () => {
      mockMailer.send.mockResolvedValue(undefined);

      await processor.process(makeJob("task.assigned", payload));

      expect(mockMailer.send).toHaveBeenCalledTimes(1);
      expect(mockMailer.send).toHaveBeenCalledWith(
        expect.objectContaining({ to: "bob@example.com" }),
      );
    });

    it("includes the task title in the subject", async () => {
      mockMailer.send.mockResolvedValue(undefined);

      await processor.process(makeJob("task.assigned", payload));

      const [opts] = mockMailer.send.mock.calls[0] as [{ subject: string }];
      expect(opts.subject).toContain("Fix auth bug");
    });
  });

  describe("task.status-changed", () => {
    const payload: TaskStatusChangedPayload = {
      taskId: "task-1",
      taskTitle: "Fix auth bug",
      assigneeEmail: "bob@example.com",
      assigneeName: "Bob",
      fromStatus: "TODO",
      toStatus: "IN_PROGRESS",
      changedByName: "Alice",
    };

    it("sends email to the assignee", async () => {
      mockMailer.send.mockResolvedValue(undefined);

      await processor.process(makeJob("task.status-changed", payload));

      expect(mockMailer.send).toHaveBeenCalledWith(
        expect.objectContaining({ to: "bob@example.com" }),
      );
    });

    it("includes both statuses in the email body", async () => {
      mockMailer.send.mockResolvedValue(undefined);

      await processor.process(makeJob("task.status-changed", payload));

      const [opts] = mockMailer.send.mock.calls[0] as [{ text: string }];
      expect(opts.text).toContain("A fazer");
      expect(opts.text).toContain("Em progresso");
    });
  });

  describe("task.due-soon", () => {
    const payload: TaskDueSoonPayload = {
      taskId: "task-1",
      taskTitle: "Fix auth bug",
      assigneeEmail: "bob@example.com",
      assigneeName: "Bob",
      dueDate: "2026-05-19T10:00:00.000Z",
    };

    it("sends email to the assignee", async () => {
      mockMailer.send.mockResolvedValue(undefined);

      await processor.process(makeJob("task.due-soon", payload));

      expect(mockMailer.send).toHaveBeenCalledWith(
        expect.objectContaining({ to: "bob@example.com" }),
      );
    });

    it("includes the task title in the subject", async () => {
      mockMailer.send.mockResolvedValue(undefined);

      await processor.process(makeJob("task.due-soon", payload));

      const [opts] = mockMailer.send.mock.calls[0] as [{ subject: string }];
      expect(opts.subject).toContain("Fix auth bug");
    });
  });

  describe("unknown job name", () => {
    it("does not throw and does not call mailer.send", async () => {
      await expect(
        processor.process(makeJob("unknown.job", {})),
      ).resolves.not.toThrow();

      expect(mockMailer.send).not.toHaveBeenCalled();
    });
  });
});
