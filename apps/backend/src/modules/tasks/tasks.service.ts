import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Priority, Prisma, Status } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { PrismaService } from '../../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { ListTaskHistoryQueryDto } from './dto/list-task-history-query.dto';
import { ListTasksQueryDto } from './dto/list-tasks-query.dto';
import { UpdateTaskStatusDto } from './dto/update-task-status.dto';
import { UpdateTaskDto } from './dto/update-task.dto';

const MAX_TAGS = 20;
const MAX_TAG_LENGTH = 30;
const ALLOWED_ATTACHMENT_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'text/plain',
]);

const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024; // 10MB

const TASK_SELECT = {
  id: true,
  title: true,
  description: true,
  status: true,
  priority: true,
  dueDate: true,
  assigneeId: true,
  createdById: true,
  createdAt: true,
  updatedAt: true,
  assignee: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },
  tags: {
    select: {
      tag: {
        select: {
          name: true,
        },
      },
    },
  },
} satisfies Prisma.TaskSelect;

type TaskPayload = Prisma.TaskGetPayload<{ select: typeof TASK_SELECT }>;

/**
 * @service TasksService
 * @description Handles task CRUD operations with hybrid board filtering (createdBy OR assignee), file attachments management, status history tracking, and email notifications via BullMQ.
 */
@Injectable()
export class TasksService {
  private readonly logger = new Logger(TasksService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
    private readonly notifications: NotificationsService,
  ) {}

  async listTasks(userId: string, query: ListTasksQueryDto) {
    const page = query.page;
    const limit = query.limit;
    const skip = (page - 1) * limit;

    // Hybrid view: show tasks created by user OR assigned to user
    const where: Prisma.TaskWhereInput = {
      OR: [{ createdById: userId }, { assigneeId: userId }],
    };

    if (query.status) {
      where.status = query.status;
    }

    if (query.priority) {
      where.priority = query.priority;
    }

    if (query.assigneeId) {
      where.assigneeId = query.assigneeId;
    }

    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    if (query.tag) {
      where.tags = {
        some: {
          tag: {
            name: query.tag.trim().toLowerCase(),
          },
        },
      };
    }

    if (query.dueFrom || query.dueTo) {
      where.dueDate = {};

      if (query.dueFrom) {
        where.dueDate.gte = new Date(query.dueFrom);
      }

      if (query.dueTo) {
        where.dueDate.lte = new Date(query.dueTo);
      }

      if (
        query.dueFrom &&
        query.dueTo &&
        new Date(query.dueFrom) > new Date(query.dueTo)
      ) {
        throw new BadRequestException(
          'dueFrom must be less than or equal to dueTo',
        );
      }
    }

    const [total, data] = await this.prisma.$transaction([
      this.prisma.task.count({ where }),
      this.prisma.task.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ updatedAt: 'desc' }],
        select: TASK_SELECT,
      }),
    ]);

    return {
      data: data.map((task) => this.toTaskResponse(task)),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async createTask(userId: string, dto: CreateTaskDto) {
    if (dto.assigneeId) {
      await this.assertAssigneeExists(dto.assigneeId);
    }

    const tags = this.normalizeTags(dto.tags);

    const task = await this.prisma.$transaction(async (tx) => {
      const created = await tx.task.create({
        data: {
          title: dto.title,
          description: dto.description,
          status: dto.status ?? Status.TODO,
          priority: dto.priority ?? Priority.MEDIUM,
          dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
          assigneeId: dto.assigneeId ?? null,
          createdById: userId,
        },
        select: {
          id: true,
        },
      });

      await this.syncTaskTags(tx, created.id, userId, tags);

      const result = await tx.task.findFirst({
        where: { id: created.id },
        select: TASK_SELECT,
      });

      if (!result) {
        throw new NotFoundException('Task not found');
      }

      return result;
    });

    if (dto.assigneeId && task.assignee && dto.assigneeId !== userId) {
      try {
        const actor = await this.usersService.findById(userId);
        await this.notifications.notifyTaskAssigned({
          taskId: task.id,
          taskTitle: task.title,
          assigneeId: task.assignee.id,
          assigneeEmail: task.assignee.email,
          assigneeName: task.assignee.name,
          assignedByName: actor?.name ?? 'Someone',
        });
      } catch (err: unknown) {
        const isRedisError =
          typeof err === 'object' &&
          err !== null &&
          'code' in err &&
          err.code === 'ECONNREFUSED';
        if (isRedisError) {
          this.logger.error(
            `Redis unavailable — task-assigned notification not queued for task ${task.id}`,
          );
        } else {
          this.logger.error(
            `Failed to enqueue task-assigned notification for task ${task.id}`,
            err instanceof Error ? err.stack : err,
          );
        }
      }
    }

    return this.toTaskResponse(task);
  }

  async updateTask(taskId: string, userId: string, dto: UpdateTaskDto) {
    const existingTask = await this.getAccessibleTaskOrThrow(taskId, userId);

    if (dto.assigneeId) {
      await this.assertAssigneeExists(dto.assigneeId);
    }

    const data: Prisma.TaskUncheckedUpdateInput = {};

    if (dto.title !== undefined) {
      data.title = dto.title;
    }

    if (dto.description !== undefined) {
      data.description = dto.description;
    }

    if (dto.priority !== undefined) {
      data.priority = dto.priority;
    }

    if (dto.dueDate !== undefined) {
      data.dueDate = dto.dueDate ? new Date(dto.dueDate) : null;
    }

    if (dto.assigneeId !== undefined) {
      data.assigneeId = dto.assigneeId;
    }

    const shouldSyncTags = dto.tags !== undefined;

    if (Object.keys(data).length === 0 && !shouldSyncTags) {
      throw new BadRequestException('No updatable fields provided');
    }

    const tags = this.normalizeTags(dto.tags);

    const task = await this.prisma.$transaction(async (tx) => {
      if (Object.keys(data).length > 0) {
        await tx.task.update({
          where: { id: taskId },
          data,
          select: { id: true },
        });
      }

      if (shouldSyncTags) {
        await this.syncTaskTags(tx, taskId, userId, tags);
      }

      const result = await tx.task.findFirst({
        where: { id: taskId },
        select: TASK_SELECT,
      });

      if (!result) {
        throw new NotFoundException('Task not found');
      }

      return result;
    });

    const assigneeChanged =
      dto.assigneeId !== undefined &&
      dto.assigneeId !== null &&
      dto.assigneeId !== existingTask.assigneeId &&
      dto.assigneeId !== userId;

    if (assigneeChanged && task.assignee) {
      try {
        const actor = await this.usersService.findById(userId);
        await this.notifications.notifyTaskAssigned({
          taskId: task.id,
          taskTitle: task.title,
          assigneeId: task.assignee.id,
          assigneeEmail: task.assignee.email,
          assigneeName: task.assignee.name,
          assignedByName: actor?.name ?? 'Someone',
        });
      } catch (err: unknown) {
        const isRedisError =
          typeof err === 'object' &&
          err !== null &&
          'code' in err &&
          err.code === 'ECONNREFUSED';
        if (isRedisError) {
          this.logger.error(
            `Redis unavailable — task-assigned notification not queued for task ${task.id}`,
          );
        } else {
          this.logger.error(
            `Failed to enqueue task-assigned notification for task ${task.id}`,
            err instanceof Error ? err.stack : err,
          );
        }
      }
    }

    return this.toTaskResponse(task);
  }

  async updateTaskStatus(
    taskId: string,
    userId: string,
    dto: UpdateTaskStatusDto,
  ) {
    const existingTask = await this.getAccessibleTaskOrThrow(taskId, userId);

    if (existingTask.status === dto.status) {
      return this.toTaskResponse(existingTask);
    }

    const updatedTask = await this.prisma.$transaction(async (tx) => {
      await tx.task.update({
        where: { id: taskId },
        data: { status: dto.status },
        select: { id: true },
      });

      await tx.taskHistory.create({
        data: {
          taskId,
          fromStatus: existingTask.status,
          toStatus: dto.status,
          changedBy: userId,
        },
      });

      const result = await tx.task.findFirst({
        where: { id: taskId },
        select: TASK_SELECT,
      });

      if (!result) {
        throw new NotFoundException('Task not found');
      }

      return result;
    });

    if (updatedTask.assignee && updatedTask.assignee.id !== userId) {
      try {
        const actor = await this.usersService.findById(userId);
        await this.notifications.notifyStatusChanged({
          taskId: updatedTask.id,
          taskTitle: updatedTask.title,
          assigneeEmail: updatedTask.assignee.email,
          assigneeName: updatedTask.assignee.name,
          fromStatus: existingTask.status,
          toStatus: dto.status,
          changedByName: actor?.name ?? 'Someone',
        });
      } catch (err: unknown) {
        const isRedisError =
          typeof err === 'object' &&
          err !== null &&
          'code' in err &&
          err.code === 'ECONNREFUSED';
        if (isRedisError) {
          this.logger.error(
            `Redis unavailable — status-changed notification not queued for task ${updatedTask.id}`,
          );
        } else {
          this.logger.error(
            `Failed to enqueue status-changed notification for task ${updatedTask.id}`,
            err instanceof Error ? err.stack : err,
          );
        }
      }
    }

    return this.toTaskResponse(updatedTask);
  }

  async deleteTask(taskId: string, userId: string) {
    // Only the creator can delete tasks
    const task = await this.prisma.task.findFirst({
      where: { id: taskId, createdById: userId },
      select: { id: true },
    });

    if (!task) {
      throw new NotFoundException(
        'Task not found or you do not have permission to delete it',
      );
    }

    const attachments = await this.prisma.taskAttachment.findMany({
      where: { taskId },
      select: { storagePath: true },
    });

    await this.prisma.$transaction([
      this.prisma.taskAttachment.deleteMany({ where: { taskId } }),
      this.prisma.taskTag.deleteMany({ where: { taskId } }),
      this.prisma.taskHistory.deleteMany({ where: { taskId } }),
      this.prisma.task.delete({ where: { id: taskId } }),
    ]);

    await Promise.allSettled(
      attachments.map((attachment) =>
        rm(attachment.storagePath, { force: true }),
      ),
    );

    return { deleted: true };
  }

  async listTaskHistory(
    taskId: string,
    userId: string,
    query: ListTaskHistoryQueryDto,
  ) {
    await this.getAccessibleTaskOrThrow(taskId, userId);

    const page = query.page;
    const limit = query.limit;
    const skip = (page - 1) * limit;

    const [total, data] = await this.prisma.$transaction([
      this.prisma.taskHistory.count({ where: { taskId } }),
      this.prisma.taskHistory.findMany({
        where: { taskId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: {
          id: true,
          taskId: true,
          fromStatus: true,
          toStatus: true,
          createdAt: true,
          changedByUser: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      }),
    ]);

    return {
      data: data.map((item) => ({
        id: item.id,
        taskId: item.taskId,
        fromStatus: item.fromStatus,
        toStatus: item.toStatus,
        changedAt: item.createdAt,
        changedBy: item.changedByUser,
      })),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async uploadAttachment(
    taskId: string,
    userId: string,
    file: {
      originalname: string;
      mimetype: string;
      size: number;
      buffer: Buffer;
    },
  ) {
    await this.getAccessibleTaskOrThrow(taskId, userId);

    if (!file) {
      throw new BadRequestException('Attachment file is required');
    }

    if (!ALLOWED_ATTACHMENT_MIME_TYPES.has(file.mimetype)) {
      throw new BadRequestException('Unsupported attachment type');
    }

    if (file.size <= 0 || file.size > MAX_ATTACHMENT_BYTES) {
      throw new BadRequestException('Attachment size is invalid');
    }

    const attachmentsDir = await this.ensureAttachmentsDirectory();
    const extension = this.resolveExtension(file.originalname, file.mimetype);
    const fileName = `${randomUUID()}${extension}`;
    const storagePath = path.join(attachmentsDir, fileName);

    await writeFile(storagePath, file.buffer);

    const attachment = await this.prisma.taskAttachment.create({
      data: {
        taskId,
        uploadedById: userId,
        originalName: file.originalname,
        storagePath,
        mimeType: file.mimetype,
        sizeBytes: file.size,
      },
      select: {
        id: true,
        taskId: true,
        originalName: true,
        mimeType: true,
        sizeBytes: true,
        createdAt: true,
      },
    });

    return attachment;
  }

  async listAttachments(taskId: string, userId: string) {
    await this.getAccessibleTaskOrThrow(taskId, userId);

    return this.prisma.taskAttachment.findMany({
      where: { taskId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        taskId: true,
        originalName: true,
        mimeType: true,
        sizeBytes: true,
        createdAt: true,
      },
    });
  }

  async getAttachmentFile(
    taskId: string,
    attachmentId: string,
    userId: string,
  ): Promise<{
    originalName: string;
    mimeType: string;
    buffer: Buffer;
  }> {
    await this.getAccessibleTaskOrThrow(taskId, userId);

    const attachment = await this.prisma.taskAttachment.findFirst({
      where: {
        id: attachmentId,
        taskId,
      },
      select: {
        originalName: true,
        mimeType: true,
        storagePath: true,
      },
    });

    if (!attachment) {
      throw new NotFoundException('Attachment not found');
    }

    let buffer: Buffer;

    try {
      buffer = await readFile(attachment.storagePath);
    } catch (error) {
      const fsError = error as NodeJS.ErrnoException;

      if (fsError.code === 'ENOENT') {
        throw new NotFoundException('Attachment file not found on disk');
      }

      throw error;
    }

    return {
      originalName: attachment.originalName,
      mimeType: attachment.mimeType,
      buffer,
    };
  }

  async deleteAttachment(taskId: string, attachmentId: string, userId: string) {
    await this.getAccessibleTaskOrThrow(taskId, userId);

    const attachment = await this.prisma.taskAttachment.findFirst({
      where: {
        id: attachmentId,
        taskId,
      },
      select: {
        id: true,
        storagePath: true,
      },
    });

    if (!attachment) {
      throw new NotFoundException('Attachment not found');
    }

    await this.prisma.taskAttachment.delete({
      where: { id: attachment.id },
    });

    await rm(attachment.storagePath, { force: true });

    return { deleted: true };
  }

  private async assertAssigneeExists(assigneeId: string) {
    const assignee = await this.usersService.findById(assigneeId);

    if (!assignee) {
      throw new BadRequestException('Assignee not found');
    }
  }

  /**
   * Get a task that the user has access to (created by them OR assigned to them)
   */
  private async getAccessibleTaskOrThrow(taskId: string, userId: string) {
    const task = await this.prisma.task.findFirst({
      where: {
        id: taskId,
        OR: [{ createdById: userId }, { assigneeId: userId }],
      },
      select: TASK_SELECT,
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    return task;
  }

  private toTaskResponse(task: TaskPayload) {
    return {
      id: task.id,
      title: task.title,
      description: task.description,
      status: task.status,
      priority: task.priority,
      dueDate: task.dueDate,
      assigneeId: task.assigneeId,
      createdById: task.createdById,
      createdAt: task.createdAt,
      updatedAt: task.updatedAt,
      assignee: task.assignee,
      tags: task.tags.map((item) => item.tag.name),
    };
  }

  private normalizeTags(input: string[] | undefined) {
    if (!input) {
      return [];
    }

    const normalized = input
      .map((tag) => tag.trim().toLowerCase())
      .filter((tag) => tag.length > 0)
      .slice(0, MAX_TAGS)
      .map((tag) => tag.slice(0, MAX_TAG_LENGTH));

    return Array.from(new Set(normalized));
  }

  private async syncTaskTags(
    tx: Prisma.TransactionClient,
    taskId: string,
    userId: string,
    tags: string[],
  ) {
    await tx.taskTag.deleteMany({ where: { taskId } });

    if (!tags.length) {
      return;
    }

    await tx.tag.createMany({
      data: tags.map((name) => ({
        name,
        createdById: userId,
      })),
      skipDuplicates: true,
    });

    const existingTags = await tx.tag.findMany({
      where: {
        createdById: userId,
        name: { in: tags },
      },
      select: {
        id: true,
      },
    });

    if (!existingTags.length) {
      return;
    }

    await tx.taskTag.createMany({
      data: existingTags.map((tag) => ({
        taskId,
        tagId: tag.id,
      })),
      skipDuplicates: true,
    });
  }

  private resolveExtension(originalName: string, mimeType: string): string {
    const fromName = path.extname(originalName).trim();

    if (fromName.length > 0 && fromName.length <= 10) {
      return fromName.toLowerCase();
    }

    switch (mimeType) {
      case 'application/pdf':
        return '.pdf';
      case 'image/png':
        return '.png';
      case 'image/jpeg':
        return '.jpg';
      case 'text/plain':
        return '.txt';
      default:
        return '';
    }
  }

  private async ensureAttachmentsDirectory() {
    const uploadsDir = path.resolve(
      process.cwd(),
      'apps/backend/uploads/tasks',
    );
    await mkdir(uploadsDir, { recursive: true });
    return uploadsDir;
  }
}
