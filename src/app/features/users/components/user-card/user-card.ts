import { Component, computed, input, output } from '@angular/core';
import { LowerCasePipe, NgClass, NgStyle, TitleCasePipe } from '@angular/common';
import { InitialsPipe } from '../../../../shared/pipes/initials.pipe';
import { EmptyState } from '../../../../shared/components/empty-state/empty-state';
import { SelectableCard } from '../../../../shared/components/selectable-card/selectable-card';
import { Project } from '../../../projects/models/project.model';
import { Task, TaskStatus } from '../../../projects/models/task.model';
import { User } from '../../models/user.model';
import { UserProjectGroup } from '../user-project-group/user-project-group';

interface ProjectTasks {
  projectId: number;
  projectName: string;
  tasks: Task[];
}

@Component({
  selector: 'app-user-card',
  imports: [
    SelectableCard,
    UserProjectGroup,
    EmptyState,
    NgClass,
    NgStyle,
    TitleCasePipe,
    LowerCasePipe,
    InitialsPipe,
  ],
  templateUrl: './user-card.html',
})
export class UserCard {
  user = input.required<User>();
  selected = input(false);
  projects = input.required<Project[]>();
  userSelected = output<User>();
  taskStatusChange = output<{ taskId: number; newStatus: TaskStatus; projectId?: number }>();
  taskDelete = output<{ taskId: number; projectId?: number }>();

  private static readonly AVATAR_COLORS = ['#6366f1', '#ec4899', '#14b8a6', '#f97316', '#8b5cf6'];

  avatarColor = computed(
    () => UserCard.AVATAR_COLORS[this.user().id % UserCard.AVATAR_COLORS.length],
  );

  groups = computed<ProjectTasks[]>(() =>
    this.projects()
      .map((project) => ({
        projectId: project.id,
        projectName: project.name,
        tasks: project.tasks.filter((task) => task.assigneeId === this.user().id),
      }))
      .filter((group) => group.tasks.length > 0),
  );

  private readonly allTasks = computed(() => this.groups().flatMap((group) => group.tasks));

  totalTasksCount = computed(() => this.allTasks().length);
  todoCount = computed(() => this.allTasks().filter((task) => task.status === 'En attente').length);
  inProgressCount = computed(() => this.allTasks().filter((task) => task.status === 'En cours').length);
  doneCount = computed(() => this.allTasks().filter((task) => task.status === 'Terminé').length);

  selectUser(): void {
    this.userSelected.emit(this.user());
  }

  onTaskStatusChange(event: { taskId: number; newStatus: TaskStatus; projectId?: number }): void {
    this.taskStatusChange.emit(event);
  }

  onTaskDelete(event: { taskId: number; projectId?: number }): void {
    this.taskDelete.emit(event);
  }
}
