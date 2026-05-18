import { Module } from '@nestjs/common';
import { TasksController } from './tasks.controller';
import { TasksService } from './tasks.service';
import { UsersModule } from '../users/users.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { DueDateScheduler } from './due-date.scheduler';

@Module({
  imports: [UsersModule, NotificationsModule],
  controllers: [TasksController],
  providers: [TasksService, DueDateScheduler],
  exports: [TasksService],
})
export class TasksModule {}
