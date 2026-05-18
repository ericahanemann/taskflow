import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Priority, Status } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import { NotificationsService } from '../notifications/notifications.service';
import { TasksService } from './tasks.service';

const mockPrisma = {
  task: {
    count: jest.fn(),
    findMany: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  taskHistory: {
    count: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    deleteMany: jest.fn(),
  },
  taskAttachment: {
    findMany: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    delete: jest.fn(),
    deleteMany: jest.fn(),
  },
  taskTag: {
    deleteMany: jest.fn(),
    createMany: jest.fn(),
  },
  tag: {
    createMany: jest.fn(),
    findMany: jest.fn(),
  },
  $transaction: jest.fn(),
};

const mockUsersService = {
  findById: jest.fn(),
};

const mockNotifications = {
  notifyTaskAssigned: jest.fn(),
  notifyStatusChanged: jest.fn(),
  notifyDueSoon: jest.fn(),
};

describe('TasksService', () => {
  let tasksService: TasksService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TasksService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: UsersService, useValue: mockUsersService },
        { provide: NotificationsService, useValue: mockNotifications },
      ],
    }).compile();

    tasksService = module.get<TasksService>(TasksService);
    jest.clearAllMocks();
  });

  describe('updateTask', () => {
    it('rejects updates for tasks that are not owned by the authenticated user', async () => {
      mockPrisma.task.findFirst.mockResolvedValue(null);

      await expect(
        tasksService.updateTask('task-1', 'user-1', { title: 'new title' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('rejects empty update payloads', async () => {
      mockPrisma.task.findFirst.mockResolvedValue({
        id: 'task-1',
        status: Status.TODO,
        assigneeId: null,
        tags: [],
      });

      await expect(
        tasksService.updateTask('task-1', 'user-1', {}),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('updateTaskStatus', () => {
    it('creates a history row when the status changes', async () => {
      mockPrisma.task.findFirst.mockResolvedValue({
        id: 'task-1',
        title: 'Task',
        description: null,
        status: Status.TODO,
        priority: Priority.MEDIUM,
        dueDate: null,
        assigneeId: null,
        createdById: 'user-1',
        createdAt: new Date(),
        updatedAt: new Date(),
        assignee: null,
        tags: [],
      });

      const tx = {
        task: {
          update: jest.fn().mockResolvedValue({
            id: 'task-1',
            title: 'Task',
            description: null,
            status: Status.IN_PROGRESS,
            priority: Priority.MEDIUM,
            dueDate: null,
            assigneeId: null,
            createdById: 'user-1',
            createdAt: new Date(),
            updatedAt: new Date(),
            assignee: null,
            tags: [],
          }),
          findFirst: jest.fn().mockResolvedValue({
            id: 'task-1',
            title: 'Task',
            description: null,
            status: Status.IN_PROGRESS,
            priority: Priority.MEDIUM,
            dueDate: null,
            assigneeId: null,
            createdById: 'user-1',
            createdAt: new Date(),
            updatedAt: new Date(),
            assignee: null,
            tags: [],
          }),
        },
        taskHistory: {
          create: jest.fn().mockResolvedValue({ id: 'history-1' }),
        },
      };

      mockPrisma.$transaction.mockImplementation(
        async (
          callback: ((prisma: typeof tx) => Promise<unknown>) | unknown[],
        ) => {
          if (typeof callback === 'function') {
            return callback(tx);
          }
          return Promise.resolve([]);
        },
      );

      await tasksService.updateTaskStatus('task-1', 'user-1', {
        status: Status.IN_PROGRESS,
      });

      expect(tx.taskHistory.create).toHaveBeenCalledWith({
        data: {
          taskId: 'task-1',
          fromStatus: Status.TODO,
          toStatus: Status.IN_PROGRESS,
          changedBy: 'user-1',
        },
      });
    });

    it('does not create history when the status remains unchanged', async () => {
      const ownedTask = {
        id: 'task-1',
        title: 'Task',
        description: null,
        status: Status.TODO,
        priority: Priority.MEDIUM,
        dueDate: null,
        assigneeId: null,
        createdById: 'user-1',
        createdAt: new Date(),
        updatedAt: new Date(),
        assignee: null,
        tags: [],
      };

      mockPrisma.task.findFirst.mockResolvedValue(ownedTask);

      const result = await tasksService.updateTaskStatus('task-1', 'user-1', {
        status: Status.TODO,
      });

      expect(result).toEqual(
        expect.objectContaining({
          id: ownedTask.id,
          status: ownedTask.status,
          tags: [],
        }),
      );
      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    });
  });

  describe('listTasks', () => {
    it('rejects invalid due date range filters', async () => {
      await expect(
        tasksService.listTasks('user-1', {
          page: 1,
          limit: 20,
          dueFrom: '2026-06-01T00:00:00.000Z',
          dueTo: '2026-05-01T00:00:00.000Z',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('notifications — self-assignment skip', () => {
    const taskWithAssignee = {
      id: 'task-1',
      title: 'Task',
      description: null,
      status: Status.TODO,
      priority: Priority.MEDIUM,
      dueDate: null,
      assigneeId: 'user-2',
      createdById: 'user-1',
      createdAt: new Date(),
      updatedAt: new Date(),
      assignee: { id: 'user-2', name: 'Bob', email: 'bob@example.com' },
      tags: [],
    };

    beforeEach(() => {
      mockUsersService.findById.mockResolvedValue({
        id: 'user-1',
        name: 'Alice',
        email: 'alice@example.com',
      });

      mockPrisma.$transaction.mockImplementation(
        async (callback: (tx: unknown) => Promise<unknown>) => {
          const tx = {
            task: {
              create: jest.fn().mockResolvedValue({ id: 'task-1' }),
              update: jest.fn().mockResolvedValue({ id: 'task-1' }),
              findFirst: jest.fn().mockResolvedValue(taskWithAssignee),
            },
            taskHistory: { create: jest.fn().mockResolvedValue({}) },
            taskTag: { deleteMany: jest.fn(), createMany: jest.fn() },
            tag: {
              createMany: jest.fn(),
              findMany: jest.fn().mockResolvedValue([]),
            },
          };
          return callback(tx);
        },
      );
    });

    it('enqueues task.assigned when assignee is different from the actor', async () => {
      mockNotifications.notifyTaskAssigned.mockResolvedValue(undefined);

      await tasksService.createTask('user-1', {
        title: 'New task',
        assigneeId: 'user-2',
      });

      expect(mockNotifications.notifyTaskAssigned).toHaveBeenCalledTimes(1);
      expect(mockNotifications.notifyTaskAssigned).toHaveBeenCalledWith(
        expect.objectContaining({
          taskId: 'task-1',
          assigneeEmail: 'bob@example.com',
          assignedByName: 'Alice',
        }),
      );
    });

    it('skips task.assigned when the actor assigns the task to themselves', async () => {
      const selfAssignedTask = {
        ...taskWithAssignee,
        assigneeId: 'user-1',
        assignee: { id: 'user-1', name: 'Alice', email: 'alice@example.com' },
      };

      mockPrisma.$transaction.mockImplementation(
        async (callback: (tx: unknown) => Promise<unknown>) => {
          const tx = {
            task: {
              create: jest.fn().mockResolvedValue({ id: 'task-1' }),
              findFirst: jest.fn().mockResolvedValue(selfAssignedTask),
            },
            taskTag: { deleteMany: jest.fn(), createMany: jest.fn() },
            tag: {
              createMany: jest.fn(),
              findMany: jest.fn().mockResolvedValue([]),
            },
          };
          return callback(tx);
        },
      );

      await tasksService.createTask('user-1', {
        title: 'New task',
        assigneeId: 'user-1', // self-assign
      });

      expect(mockNotifications.notifyTaskAssigned).not.toHaveBeenCalled();
    });

    it('enqueues task.status-changed when the assignee is not the actor', async () => {
      mockPrisma.task.findFirst.mockResolvedValue(taskWithAssignee);
      mockNotifications.notifyStatusChanged.mockResolvedValue(undefined);

      const tx = {
        task: {
          update: jest.fn(),
          findFirst: jest.fn().mockResolvedValue(taskWithAssignee),
        },
        taskHistory: { create: jest.fn().mockResolvedValue({}) },
      };

      mockPrisma.$transaction.mockImplementation(
        async (callback: (tx: unknown) => Promise<unknown>) => callback(tx),
      );

      await tasksService.updateTaskStatus('task-1', 'user-1', {
        status: Status.IN_PROGRESS,
      });

      expect(mockNotifications.notifyStatusChanged).toHaveBeenCalledTimes(1);
      expect(mockNotifications.notifyStatusChanged).toHaveBeenCalledWith(
        expect.objectContaining({
          taskId: 'task-1',
          fromStatus: Status.TODO,
          toStatus: Status.IN_PROGRESS,
          assigneeEmail: 'bob@example.com',
        }),
      );
    });

    it('skips task.status-changed when there is no assignee', async () => {
      const taskNoAssignee = {
        ...taskWithAssignee,
        assigneeId: null,
        assignee: null,
      };
      mockPrisma.task.findFirst.mockResolvedValue(taskNoAssignee);

      const tx = {
        task: {
          update: jest.fn(),
          findFirst: jest.fn().mockResolvedValue(taskNoAssignee),
        },
        taskHistory: { create: jest.fn().mockResolvedValue({}) },
      };

      mockPrisma.$transaction.mockImplementation(
        async (callback: (tx: unknown) => Promise<unknown>) => callback(tx),
      );

      await tasksService.updateTaskStatus('task-1', 'user-1', {
        status: Status.IN_PROGRESS,
      });

      expect(mockNotifications.notifyStatusChanged).not.toHaveBeenCalled();
    });
  });
});
