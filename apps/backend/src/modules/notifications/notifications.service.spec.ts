import { Test, TestingModule } from '@nestjs/testing';
import { getQueueToken } from '@nestjs/bullmq';
import { NotificationsService } from './notifications.service';
import {
  TaskAssignedPayload,
  TaskDueSoonPayload,
  TaskStatusChangedPayload,
} from './notification.types';

const QUEUE_TOKEN = getQueueToken('notifications');

const mockQueue = {
  add: jest.fn(),
};

const RETRY_OPTIONS = {
  attempts: 3,
  backoff: { type: 'exponential', delay: 2_000 },
};

describe('NotificationsService', () => {
  let service: NotificationsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationsService,
        { provide: QUEUE_TOKEN, useValue: mockQueue },
      ],
    }).compile();

    service = module.get<NotificationsService>(NotificationsService);
    jest.clearAllMocks();
  });

  describe('notifyTaskAssigned', () => {
    const payload: TaskAssignedPayload = {
      taskId: 'task-1',
      taskTitle: 'Fix auth bug',
      assigneeId: 'user-2',
      assigneeEmail: 'bob@example.com',
      assigneeName: 'Bob',
      assignedByName: 'Alice',
    };

    it('calls queue.add with job name task.assigned and the payload', async () => {
      mockQueue.add.mockResolvedValue({ id: 'job-1' });

      await service.notifyTaskAssigned(payload);

      expect(mockQueue.add).toHaveBeenCalledTimes(1);
      expect(mockQueue.add).toHaveBeenCalledWith(
        'task.assigned',
        payload,
        expect.objectContaining(RETRY_OPTIONS),
      );
    });

    it('uses exponential backoff with 3 attempts', async () => {
      mockQueue.add.mockResolvedValue({ id: 'job-1' });

      await service.notifyTaskAssigned(payload);

      const [, , opts] = mockQueue.add.mock.calls[0] as [
        string,
        TaskAssignedPayload,
        typeof RETRY_OPTIONS,
      ];
      expect(opts.attempts).toBe(3);
      expect(opts.backoff.type).toBe('exponential');
    });
  });

  describe('notifyStatusChanged', () => {
    const payload: TaskStatusChangedPayload = {
      taskId: 'task-1',
      taskTitle: 'Fix auth bug',
      assigneeEmail: 'bob@example.com',
      assigneeName: 'Bob',
      fromStatus: 'TODO',
      toStatus: 'IN_PROGRESS',
      changedByName: 'Alice',
    };

    it('calls queue.add with job name task.status-changed and the payload', async () => {
      mockQueue.add.mockResolvedValue({ id: 'job-2' });

      await service.notifyStatusChanged(payload);

      expect(mockQueue.add).toHaveBeenCalledWith(
        'task.status-changed',
        payload,
        expect.objectContaining(RETRY_OPTIONS),
      );
    });

    it('uses a 5-minute time window for deduplication', async () => {
      mockQueue.add.mockResolvedValue({ id: 'job-2' });

      await service.notifyStatusChanged(payload);

      const [, , opts] = mockQueue.add.mock.calls[0] as [
        string,
        TaskStatusChangedPayload,
        { jobId: string },
      ];
      expect(opts.jobId).toMatch(/^status-task-1-\d+$/);
    });

    it('produces the same job ID for calls within the same 5-minute window', async () => {
      mockQueue.add.mockResolvedValue({ id: 'job-2' });

      // Call twice within the same time window
      await service.notifyStatusChanged(payload);
      await service.notifyStatusChanged(payload);

      const addCalls = mockQueue.add.mock.calls as Array<
        [string, TaskStatusChangedPayload, { jobId: string }]
      >;
      const ids = addCalls.map(([, , options]) => options.jobId);
      expect(ids[0]).toBe(ids[1]);
    });
  });

  describe('notifyDueSoon', () => {
    const payload: TaskDueSoonPayload = {
      taskId: 'task-1',
      taskTitle: 'Fix auth bug',
      assigneeEmail: 'bob@example.com',
      assigneeName: 'Bob',
      dueDate: '2026-05-19T10:00:00.000Z',
    };

    it('calls queue.add with job name task.due-soon and the payload', async () => {
      mockQueue.add.mockResolvedValue({ id: 'job-3' });

      await service.notifyDueSoon(payload);

      expect(mockQueue.add).toHaveBeenCalledWith(
        'task.due-soon',
        payload,
        expect.objectContaining(RETRY_OPTIONS),
      );
    });

    it('uses a deterministic job ID based on taskId and due date day', async () => {
      mockQueue.add.mockResolvedValue({ id: 'job-3' });

      await service.notifyDueSoon(payload);

      const [, , opts] = mockQueue.add.mock.calls[0] as [
        string,
        TaskDueSoonPayload,
        { jobId: string },
      ];
      expect(opts.jobId).toBe('due-soon:task-1:2026-05-19');
    });

    it('produces the same job ID for two calls on the same due-date day', async () => {
      mockQueue.add.mockResolvedValue({ id: 'job-3' });

      const payloadVariant = {
        ...payload,
        dueDate: '2026-05-19T23:59:00.000Z',
      };

      await service.notifyDueSoon(payload);
      await service.notifyDueSoon(payloadVariant);

      const addCalls = mockQueue.add.mock.calls as Array<
        [string, TaskDueSoonPayload, { jobId: string }]
      >;
      const ids = addCalls.map(([, , options]) => options.jobId);
      expect(ids[0]).toBe(ids[1]);
    });
  });
});
