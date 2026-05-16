import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCookieAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { TasksService } from './tasks.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { UpdateTaskStatusDto } from './dto/update-task-status.dto';
import { ListTasksQueryDto } from './dto/list-tasks-query.dto';
import { ListTaskHistoryQueryDto } from './dto/list-task-history-query.dto';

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
  @ApiOperation({ summary: 'List tasks owned by the authenticated user' })
  @ApiBadRequestResponse({ description: 'Invalid query parameters' })
  listTasks(
    @CurrentUser() user: { id: string },
    @Query() query: ListTasksQueryDto,
  ) {
    return this.tasksService.listTasks(user.id, query);
  }

  @Post()
  @ApiOperation({ summary: 'Create a task' })
  @ApiBadRequestResponse({ description: 'Invalid request payload' })
  createTask(@CurrentUser() user: { id: string }, @Body() dto: CreateTaskDto) {
    return this.tasksService.createTask(user.id, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update task fields except status' })
  @ApiBadRequestResponse({ description: 'Invalid request payload' })
  @ApiNotFoundResponse({ description: 'Task not found' })
  updateTask(
    @Param('id') taskId: string,
    @CurrentUser() user: { id: string },
    @Body() dto: UpdateTaskDto,
  ) {
    return this.tasksService.updateTask(taskId, user.id, dto);
  }

  @Patch(':id/status')
  @ApiOperation({
    summary: 'Update task status and append task history if changed',
  })
  @ApiBadRequestResponse({ description: 'Invalid request payload' })
  @ApiNotFoundResponse({ description: 'Task not found' })
  updateTaskStatus(
    @Param('id') taskId: string,
    @CurrentUser() user: { id: string },
    @Body() dto: UpdateTaskStatusDto,
  ) {
    return this.tasksService.updateTaskStatus(taskId, user.id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete task and related task history records' })
  @ApiNotFoundResponse({ description: 'Task not found' })
  deleteTask(@Param('id') taskId: string, @CurrentUser() user: { id: string }) {
    return this.tasksService.deleteTask(taskId, user.id);
  }

  @Get(':id/history')
  @ApiOperation({ summary: 'List task status history for a task' })
  @ApiBadRequestResponse({ description: 'Invalid query parameters' })
  @ApiNotFoundResponse({ description: 'Task not found' })
  listTaskHistory(
    @Param('id') taskId: string,
    @CurrentUser() user: { id: string },
    @Query() query: ListTaskHistoryQueryDto,
  ) {
    return this.tasksService.listTaskHistory(taskId, user.id, query);
  }
}
