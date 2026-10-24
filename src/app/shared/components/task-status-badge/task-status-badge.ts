import { Component, input } from '@angular/core';
import { NgClass } from '@angular/common';
import { TaskStatus } from '../../../features/projects/models/task.model';

@Component({
  selector: 'app-task-status-badge',
  imports: [NgClass],
  template: `
    <span
      class="inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-semibold"
      [ngClass]="statusClasses[status()]"
    >
      {{ status() }}
    </span>
  `,
})
export class TaskStatusBadge {
  status = input.required<TaskStatus>();

  readonly statusClasses: Record<TaskStatus, string> = {
    'En attente': 'bg-yellow-100 text-yellow-700',
    'En cours': 'bg-blue-100 text-blue-700',
    'Terminé': 'bg-green-100 text-green-700',
  };
}
