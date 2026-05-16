import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Priority, Prisma, Status } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { UpdateTaskStatusDto } from './dto/update-task-status.dto';
import { ListTasksQueryDto } from './dto/list-tasks-query.dto';
import { ListTaskHistoryQueryDto } from './dto/list-task-history-query.dto';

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
} satisfies Prisma.TaskSelect;

@Injectable()
export class TasksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
  ) {}

  async listTasks(userId: string, query: ListTasksQueryDto) {
    const page = query.page;
    const limit = query.limit;
    const skip = (page - 1) * limit;

    const where: Prisma.TaskWhereInput = {
      createdById: userId,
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
      data,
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

    const task = await this.prisma.task.create({
      data: {
        title: dto.title,
        description: dto.description,
        status: dto.status ?? Status.TODO,
        priority: dto.priority ?? Priority.MEDIUM,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
        assigneeId: dto.assigneeId ?? null,
        createdById: userId,
      },
      select: TASK_SELECT,
    });

    return task;
  }

  async updateTask(taskId: string, userId: string, dto: UpdateTaskDto) {
    await this.getOwnedTaskOrThrow(taskId, userId);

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

    if (Object.keys(data).length === 0) {
      throw new BadRequestException('No updatable fields provided');
    }

    const updatedTask = await this.prisma.task.update({
      where: { id: taskId },
      data,
      select: TASK_SELECT,
    });

    return updatedTask;
  }

  async updateTaskStatus(
    taskId: string,
    userId: string,
    dto: UpdateTaskStatusDto,
  ) {
    const existingTask = await this.getOwnedTaskOrThrow(taskId, userId);

    if (existingTask.status === dto.status) {
      return existingTask;
    }

    const updatedTask = await this.prisma.$transaction(async (tx) => {
      const task = await tx.task.update({
        where: { id: taskId },
        data: { status: dto.status },
        select: TASK_SELECT,
      });

      await tx.taskHistory.create({
        data: {
          taskId,
          fromStatus: existingTask.status,
          toStatus: dto.status,
          changedBy: userId,
        },
      });

      return task;
    });

    return updatedTask;
  }

  async deleteTask(taskId: string, userId: string) {
    await this.getOwnedTaskOrThrow(taskId, userId);

    await this.prisma.$transaction([
      this.prisma.taskHistory.deleteMany({ where: { taskId } }),
      this.prisma.task.delete({ where: { id: taskId } }),
    ]);

    return { deleted: true };
  }

  async listTaskHistory(
    taskId: string,
    userId: string,
    query: ListTaskHistoryQueryDto,
  ) {
    await this.getOwnedTaskOrThrow(taskId, userId);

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
      }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  private async assertAssigneeExists(assigneeId: string) {
    const assignee = await this.usersService.findById(assigneeId);

    if (!assignee) {
      throw new BadRequestException('Assignee not found');
    }
  }

  private async getOwnedTaskOrThrow(taskId: string, userId: string) {
    const task = await this.prisma.task.findFirst({
      where: {
        id: taskId,
        createdById: userId,
      },
      select: TASK_SELECT,
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    return task;
  }
}
