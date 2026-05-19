import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Res,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBody,
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiConsumes,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { TasksService } from './tasks.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { UpdateTaskStatusDto } from './dto/update-task-status.dto';
import { ListTasksQueryDto } from './dto/list-tasks-query.dto';
import { ListTaskHistoryQueryDto } from './dto/list-task-history-query.dto';
import { TaskResponseDto } from './dto/task-response.dto';
import { TasksListResponseDto } from './dto/tasks-list-response.dto';
import { TaskHistoryResponseDto } from './dto/task-history-response.dto';
import {
  AttachmentsListResponseDto,
  AttachmentDto,
  DeleteAttachmentResponseDto,
} from './dto/attachment-response.dto';
import { DeleteTaskResponseDto } from './dto/delete-task-response.dto';

/**
 * @controller TasksController
 * @description REST API for task CRUD, status updates with history tracking, and file attachments management.
 */
@ApiTags('Tasks')
@ApiCookieAuth('token')
@UseGuards(JwtAuthGuard)
@ApiUnauthorizedResponse({ description: 'Missing or invalid JWT cookie' })
@ApiForbiddenResponse({ description: 'Access forbidden' })
@ApiConflictResponse({ description: 'Conflict while processing request' })
@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get()
  @ApiOperation({
    summary: 'List tasks with hybrid board view',
    description:
      'Returns paginated tasks created by or assigned to the authenticated user (hybrid board model). Supports filtering by status, priority, assignee, tags, due date range, and full-text search.',
  })
  @ApiOkResponse({
    description: 'Paginated list of tasks',
    type: TasksListResponseDto,
  })
  @ApiBadRequestResponse({
    description:
      'Invalid query parameters - check filters and pagination values',
  })
  listTasks(
    @CurrentUser() user: { id: string },
    @Query() query: ListTasksQueryDto,
  ) {
    return this.tasksService.listTasks(user.id, query);
  }

  @Post()
  @ApiOperation({
    summary: 'Create a new task',
    description:
      'Creates a task with title, description, priority, status, due date, assignee, and tags. Automatically sets the authenticated user as creator. Sends email notification if assignee is set.',
  })
  @ApiBody({ type: CreateTaskDto })
  @ApiCreatedResponse({
    description: 'Task created successfully',
    type: TaskResponseDto,
  })
  @ApiBadRequestResponse({
    description:
      'Invalid payload - check required fields and tag limits (max 20)',
  })
  createTask(@CurrentUser() user: { id: string }, @Body() dto: CreateTaskDto) {
    return this.tasksService.createTask(user.id, dto);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update task fields (except status)',
    description:
      'Updates task fields like title, description, priority, due date, assignee, and tags. Status updates must use the dedicated PATCH /tasks/:id/status endpoint. Sends email notification if assignee changes.',
  })
  @ApiParam({
    name: 'id',
    description: 'Task unique identifier',
    example: 'cm2x3y4z5a6b7c8d9e0f1g2h',
  })
  @ApiBody({ type: UpdateTaskDto })
  @ApiOkResponse({
    description: 'Task updated successfully',
    type: TaskResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid payload - check field formats and constraints',
  })
  @ApiNotFoundResponse({
    description:
      'Task not found or user lacks permission (creator or assignee only)',
  })
  updateTask(
    @Param('id') taskId: string,
    @CurrentUser() user: { id: string },
    @Body() dto: UpdateTaskDto,
  ) {
    return this.tasksService.updateTask(taskId, user.id, dto);
  }

  @Patch(':id/status')
  @ApiOperation({
    summary: 'Update task status with history tracking',
    description:
      'Changes task status and creates a history entry if status changed. Triggers email notification to assignee. This is the only endpoint that should modify task status.',
  })
  @ApiParam({
    name: 'id',
    description: 'Task unique identifier',
    example: 'cm2x3y4z5a6b7c8d9e0f1g2h',
  })
  @ApiBody({ type: UpdateTaskStatusDto })
  @ApiOkResponse({
    description: 'Task status updated successfully',
    type: TaskResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid status value',
  })
  @ApiNotFoundResponse({
    description: 'Task not found or user lacks permission',
  })
  updateTaskStatus(
    @Param('id') taskId: string,
    @CurrentUser() user: { id: string },
    @Body() dto: UpdateTaskStatusDto,
  ) {
    return this.tasksService.updateTaskStatus(taskId, user.id, dto);
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Delete task and all related data',
    description:
      'Permanently deletes task, its history, and attachments. Only creator or assignee can delete. Files are removed from filesystem.',
  })
  @ApiParam({
    name: 'id',
    description: 'Task unique identifier',
    example: 'cm2x3y4z5a6b7c8d9e0f1g2h',
  })
  @ApiOkResponse({
    description: 'Task deleted successfully',
    type: DeleteTaskResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Task not found or user lacks permission',
  })
  deleteTask(@Param('id') taskId: string, @CurrentUser() user: { id: string }) {
    return this.tasksService.deleteTask(taskId, user.id);
  }

  @Get(':id/history')
  @ApiOperation({
    summary: 'List task status change history',
    description:
      'Returns paginated history of status transitions for a task. Useful for audit trails and tracking task progression.',
  })
  @ApiParam({
    name: 'id',
    description: 'Task unique identifier',
    example: 'cm2x3y4z5a6b7c8d9e0f1g2h',
  })
  @ApiOkResponse({
    description: 'Paginated task history',
    type: TaskHistoryResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid pagination parameters',
  })
  @ApiNotFoundResponse({
    description: 'Task not found or user lacks permission',
  })
  listTaskHistory(
    @Param('id') taskId: string,
    @CurrentUser() user: { id: string },
    @Query() query: ListTaskHistoryQueryDto,
  ) {
    return this.tasksService.listTaskHistory(taskId, user.id, query);
  }

  @Post(':id/attachments')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 10 * 1024 * 1024,
      },
    }),
  )
  @ApiOperation({
    summary: 'Upload file attachment to task',
    description:
      'Uploads a file (PDF, PNG, JPEG, TXT) up to 10MB. Files are stored in local filesystem. Supports images and documents for task documentation.',
  })
  @ApiParam({
    name: 'id',
    description: 'Task unique identifier',
    example: 'cm2x3y4z5a6b7c8d9e0f1g2h',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'File to upload (PDF, PNG, JPEG, TXT only)',
        },
      },
    },
  })
  @ApiCreatedResponse({
    description: 'File uploaded successfully',
    type: AttachmentDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid file type or size exceeds 10MB',
  })
  @ApiNotFoundResponse({
    description: 'Task not found or user lacks permission',
  })
  uploadAttachment(
    @Param('id') taskId: string,
    @CurrentUser() user: { id: string },
    @UploadedFile()
    file: {
      originalname: string;
      mimetype: string;
      size: number;
      buffer: Buffer;
    },
  ) {
    return this.tasksService.uploadAttachment(taskId, user.id, file);
  }

  @Get(':id/attachments')
  @ApiOperation({
    summary: 'List task attachments',
    description:
      'Returns all file attachments for a task with metadata (filename, size, MIME type).',
  })
  @ApiParam({
    name: 'id',
    description: 'Task unique identifier',
    example: 'cm2x3y4z5a6b7c8d9e0f1g2h',
  })
  @ApiOkResponse({
    description: 'List of task attachments',
    type: AttachmentsListResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Task not found or user lacks permission',
  })
  listAttachments(
    @Param('id') taskId: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.tasksService.listAttachments(taskId, user.id);
  }

  @Get(':id/attachments/:attachmentId/download')
  @ApiOperation({
    summary: 'Download task attachment',
    description:
      'Streams the file content with appropriate Content-Type and Content-Disposition headers for browser download.',
  })
  @ApiParam({
    name: 'id',
    description: 'Task unique identifier',
    example: 'cm2x3y4z5a6b7c8d9e0f1g2h',
  })
  @ApiParam({
    name: 'attachmentId',
    description: 'Attachment unique identifier',
    example: 'cm4a5t6t7a8c9h0m1e2n3t',
  })
  @ApiOkResponse({
    description: 'File stream with download headers',
  })
  @ApiNotFoundResponse({
    description: 'Task, attachment not found, or user lacks permission',
  })
  async downloadAttachment(
    @Param('id') taskId: string,
    @Param('attachmentId') attachmentId: string,
    @CurrentUser() user: { id: string },
    @Res({ passthrough: true }) response: Response,
  ) {
    const file = await this.tasksService.getAttachmentFile(
      taskId,
      attachmentId,
      user.id,
    );

    const safeFileName = file.originalName.replace(/[\r\n"]/g, '_');

    response.setHeader('Content-Type', file.mimeType);
    response.setHeader(
      'Content-Disposition',
      `attachment; filename="${safeFileName}"`,
    );

    return new StreamableFile(file.buffer);
  }

  @Delete(':id/attachments/:attachmentId')
  @ApiOperation({
    summary: 'Delete task attachment',
    description:
      'Permanently removes attachment from database and deletes file from filesystem.',
  })
  @ApiParam({
    name: 'id',
    description: 'Task unique identifier',
    example: 'cm2x3y4z5a6b7c8d9e0f1g2h',
  })
  @ApiParam({
    name: 'attachmentId',
    description: 'Attachment unique identifier',
    example: 'cm4a5t6t7a8c9h0m1e2n3t',
  })
  @ApiOkResponse({
    description: 'Attachment deleted successfully',
    type: DeleteAttachmentResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Task, attachment not found, or user lacks permission',
  })
  deleteAttachment(
    @Param('id') taskId: string,
    @Param('attachmentId') attachmentId: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.tasksService.deleteAttachment(taskId, attachmentId, user.id);
  }
}
