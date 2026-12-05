import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ProjectService } from '../../../../core/services/project.service';
import { UserService } from '../../../../core/services/user.service';
import { EmptyState } from '../../../../shared/components/empty-state/empty-state';
import { TaskStatus } from '../../../projects/models/task.model';
import { User } from '../../models/user.model';
import { UserCard } from '../user-card/user-card';

@Component({
  selector: 'app-user-list',
  imports: [FormsModule, UserCard, EmptyState],
  templateUrl: './user-list.html',
})
export class UserList {
  private readonly userService = inject(UserService);
  private readonly projectService = inject(ProjectService);

  users = signal<User[]>([]);
  projects = this.projectService.projects;
  /** TP5 partie 2 : chargement / erreur des deux services. */
  loading = computed(() => this.userService.loading() || this.projectService.loading());
  error = computed(() => this.userService.error() ?? this.projectService.error());
  searchTerm = signal('');
  selectedUser = signal<User | null>(null);

  filteredUsers = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    return this.users().filter(
      (user) =>
        user.name.toLowerCase().includes(term) || user.email.toLowerCase().includes(term),
    );
  });

  constructor() {
    console.log(`[UserList] ProjectService id = ${this.projectService.id}`);
    this.userService.getUsers().subscribe((users) => this.users.set(users));
  }

  retry(): void {
    this.userService.loadUsers();
    this.projectService.loadProjects();
  }

  onUserSelected(user: User): void {
    this.selectedUser.set(user);
  }

  onTaskStatusChange(event: { taskId: number; newStatus: TaskStatus; projectId?: number }): void {
    this.projectService.updateTaskStatus(event.taskId, event.newStatus, event.projectId);
  }

  onTaskDelete(event: { taskId: number; projectId?: number }): void {
    this.projectService.deleteTask(event.taskId, event.projectId);
  }
}
