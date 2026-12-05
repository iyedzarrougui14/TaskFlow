import { Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { UserService } from '../../../../core/services/user.service';
import { TaskItem } from '../task-item/task-item';
import { User } from '../../../users/models/user.model';
import { Task, TaskStatus } from '../../models/task.model';

@Component({
  selector: 'app-task-list',
  imports: [TaskItem],
  templateUrl: './task-list.html',
})
export class TaskList implements OnInit {
  private readonly userService = inject(UserService);
  private readonly users = signal<User[]>([]);

  tasks = input.required<Task[]>();
  showAssignee = input(true);
  descriptionLimit = input(40);
  projectId = input<number>();
  /** TP6 : affiche un bouton « Modifier » sur chaque tâche. */
  editable = input(false);

  taskStatusChange = output<{ taskId: number; newStatus: TaskStatus; projectId?: number }>();
  taskDelete = output<{ taskId: number; projectId?: number }>();
  taskEdit = output<{ task: Task; projectId?: number }>();

  statusFilter = signal<'all' | TaskStatus>('all');

  filteredTasks = computed(() => {
    const filter = this.statusFilter();
    const tasks = this.tasks();
    return filter === 'all' ? tasks : tasks.filter((task) => task.status === filter);
  });

  ngOnInit(): void {
    this.userService.getUsers().subscribe((users) => this.users.set(users));
  }

  assigneeName(task: Task): string | null {
    if (task.assigneeId === undefined) return null;
    return this.users().find((user) => user.id === task.assigneeId)?.name ?? null;
  }

  onTaskStatusChange(event: { taskId: number; newStatus: TaskStatus }): void {
    this.taskStatusChange.emit({
      taskId: event.taskId,
      newStatus: event.newStatus,
      projectId: this.projectId(),
    });
  }

  onTaskEdit(task: Task): void {
    this.taskEdit.emit({ task, projectId: this.projectId() });
  }

  onTaskDelete(event: { taskId: number }): void {
    this.taskDelete.emit({ taskId: event.taskId, projectId: this.projectId() });
  }
}
