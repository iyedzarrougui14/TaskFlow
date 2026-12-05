import { Component, computed, input, output } from '@angular/core';
import { DatePipe, NgClass, NgStyle } from '@angular/common';
import { DeadlinePipe } from '../../../../shared/pipes/deadline.pipe';
import { TruncatePipe } from '../../../../shared/pipes/truncate.pipe';
import { HighlightDirective } from '../../../../shared/directives/highlight.directive';
import { OverdueDirective } from '../../../../shared/directives/overdue.directive';
import { TooltipDirective } from '../../../../shared/directives/tooltip.directive';
import { TaskStatusBadge } from '../../../../shared/components/task-status-badge/task-status-badge';
import { Task, TaskPriority, TaskStatus } from '../../models/task.model';

@Component({
  selector: 'app-task-item',
  imports: [
    NgClass, NgStyle, DatePipe, DeadlinePipe, TruncatePipe,
    HighlightDirective, OverdueDirective, TooltipDirective, TaskStatusBadge,
  ],
  templateUrl: './task-item.html',
})
export class TaskItem {
  task = input.required<Task>();
  showAssignee = input(true);
  assigneeName = input<string | null>(null);
  descriptionLimit = input(40);
  /** TP6 : affiche le bouton « Modifier » (désactivé dans les vues sans formulaire). */
  editable = input(false);

  /** Indication visuelle de l'échéance (utilisée avec ngStyle) : couleur + part de la barre. */
  deadlineIndicator = computed(() => {
    const { dueDate, status } = this.task();
    if (!dueDate) return { color: '#cbd5e1', label: 'Sans échéance' };
    if (status === 'Terminé') return { color: '#22c55e', label: 'Terminée' };
    const [y, m, d] = dueDate.split('-').map(Number);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const days = Math.round((new Date(y, m - 1, d).getTime() - today.getTime()) / 86_400_000);
    if (days < 0) return { color: '#ef4444', label: 'En retard' };
    if (days <= 3) return { color: '#f59e0b', label: 'Échéance proche' };
    return { color: '#3b82f6', label: 'Dans les délais' };
  });

  /** Partie de la description coupée par la troncature : affichée au survol, à la suite du texte. */
  descriptionTail = computed(() => {
    const text = this.task().description ?? '';
    const limit = this.descriptionLimit();
    if (text.length <= limit) return '';
    return text.slice(text.slice(0, limit).trimEnd().length);
  });

  taskStatusChange = output<{ taskId: number; newStatus: TaskStatus }>();
  taskDelete = output<{ taskId: number }>();
  /** TP6 : demande de modification ; la tâche est transmise telle quelle (le formulaire en fait une copie). */
  taskEdit = output<Task>();

  cycleStatus(): void {
    const current = this.task().status;
    let next: TaskStatus = 'En attente';
    if (current === 'En attente') {
      next = 'En cours';
    } else if (current === 'En cours') {
      next = 'Terminé';
    } else if (current === 'Terminé') {
      next = 'En attente';
    }
    this.taskStatusChange.emit({ taskId: this.task().id, newStatus: next });
  }

  editTask(): void {
    this.taskEdit.emit(this.task());
  }

  deleteTask(): void {
    this.taskDelete.emit({ taskId: this.task().id });
  }

  readonly borderClasses: Record<TaskStatus, string> = {
    'En attente': 'border-l-4 border-yellow-400 bg-yellow-50',
    'En cours': 'border-l-4 border-blue-500 bg-blue-50',
    'Terminé': 'border-l-4 border-green-500 bg-green-50',
  };

  readonly statusClasses: Record<TaskStatus, string> = {
    'En attente': 'text-yellow-700',
    'En cours': 'text-blue-700',
    'Terminé': 'text-green-700',
  };

  readonly priorityClasses: Record<TaskPriority, string> = {
    Haute: 'bg-red-100 text-red-700',
    Moyenne: 'bg-orange-100 text-orange-700',
    Basse: 'bg-gray-200 text-gray-700',
  };
}
