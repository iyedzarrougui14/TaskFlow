import { Component, computed, inject, input, output, signal, viewChild } from '@angular/core';
import {
  CurrencyPipe,
  DatePipe,
  DecimalPipe,
  KeyValuePipe,
  NgClass,
  NgStyle,
  PercentPipe,
  SlicePipe,
  UpperCasePipe,
} from '@angular/common';
import { finalize, Observable } from 'rxjs';
import { Project, ProjectFormValue, ProjectStatus } from '../../models/project.model';
import { Task, TaskPriority, TaskStatus } from '../../models/task.model';
import { TaskFormValue } from '../../../tasks/models/task-form.model';
import { TaskForm } from '../../../tasks/components/task-form/task-form';
import { ProjectForm } from '../project-form/project-form';
import { ProjectService } from '../../../../core/services/project.service';
import { TaskService } from '../../../../core/services/task.service';
import { FavoritesService } from '../../../../core/services/favorites.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { SelectableCard } from '../../../../shared/components/selectable-card/selectable-card';
import { TaskList } from '../task-list/task-list';

/** Formulaire ouvert dans la carte ; null = aucun. */
type CardEditor =
  | { kind: 'project' }
  | { kind: 'new-task' }
  | { kind: 'edit-task'; task: Task }
  | null;

@Component({
  selector: 'app-project-card',
  imports: [
    SelectableCard,
    TaskList,
    ProjectForm,
    TaskForm,
    NgClass,
    NgStyle,
    UpperCasePipe,
    DatePipe,
    CurrencyPipe,
    PercentPipe,
    DecimalPipe,
    SlicePipe,
    KeyValuePipe,
  ],
  templateUrl: './project-card.html',
})
export class ProjectCard {
  readonly favorites = inject(FavoritesService);
  private readonly notifications = inject(NotificationService);
  private readonly projectService = inject(ProjectService);
  private readonly taskService = inject(TaskService);

  project = input.required<Project>();
  selected = input(false);

  projectSelected = output<Project>();
  taskStatusChange = output<{ taskId: number; newStatus: TaskStatus; projectId: number }>();
  taskDelete = output<{ taskId: number; projectId: number }>();
  projectDelete = output<number>();

  readonly statusClasses: Record<ProjectStatus, string> = {
    'En attente': 'bg-amber-100 text-amber-800',
    'En cours': 'bg-blue-100 text-blue-800',
    'Terminé': 'bg-emerald-100 text-emerald-800',
  };

  showAll = signal(false);

  /** TP6 : formulaire actuellement ouvert dans la carte (un seul à la fois). */
  editor = signal<CardEditor>(null);
  saving = signal(false);
  submitError = signal<string | null>(null);

  private readonly projectForm = viewChild(ProjectForm);
  private readonly taskForm = viewChild(TaskForm);

  /** Tâche transmise à TaskForm : null en création, la tâche choisie en modification. */
  editedTask = computed<Task | null>(() => {
    const editor = this.editor();
    return editor?.kind === 'edit-task' ? editor.task : null;
  });

  completedTasksCount = computed(() =>
    this.project().tasks.filter((task) => task.status === 'Terminé').length,
  );

  completionRate = computed(() => {
    const tasks = this.project().tasks;
    return tasks.length === 0 ? 0 : this.completedTasksCount() / tasks.length;
  });

  averageCost = computed(() => {
    const { budget, tasks } = this.project();
    return tasks.length === 0 ? 0 : budget / tasks.length;
  });

  barColor = computed(() => {
    const pct = this.completionRate() * 100;
    if (pct < 34) return '#ef4444';
    if (pct <= 66) return '#f59e0b';
    return '#22c55e';
  });

  tasksByPriority = computed<Record<TaskPriority, number>>(() => {
    const counts: Record<TaskPriority, number> = { Basse: 0, Haute: 0, Moyenne: 0 };
    for (const task of this.project().tasks) counts[task.priority]++;
    return counts;
  });

  toggleShowAll(): void {
    this.showAll.update((value) => !value);
  }

  toggleFavorite(): void {
    this.favorites.toggle(this.project().id);
    const added = this.favorites.isFavorite(this.project().id);
    this.notifications.show(
      added ? `« ${this.project().name} » ajouté aux favoris` : `« ${this.project().name} » retiré des favoris`,
      'success',
    );
  }

  deleteProject(): void {
    this.projectDelete.emit(this.project().id);
  }

  // ---- TP6 : ouverture / fermeture des formulaires ----

  openProjectEditor(): void {
    this.openEditor({ kind: 'project' });
  }

  openNewTask(): void {
    this.openEditor({ kind: 'new-task' });
  }

  openEditTask(task: Task): void {
    this.openEditor({ kind: 'edit-task', task });
  }

  closeEditor(): void {
    this.editor.set(null);
    this.submitError.set(null);
  }

  private openEditor(editor: NonNullable<CardEditor>): void {
    this.submitError.set(null);
    this.editor.set(editor);
  }

  // ---- TP6 : réception des données validées (output() des formulaires) ----

  /** Modification du projet : on fusionne dans une COPIE, l'objet reçu en entrée n'est jamais modifié. */
  onProjectFormSaved(value: ProjectFormValue): void {
    const current = this.project();
    const updated: Project = { ...current, ...value };
    this.persist(
      this.projectService.updateProject(current.id, updated),
      `Projet « ${updated.name} » modifié`,
      this.projectForm(),
    );
  }

  /** Création ou modification d'une tâche selon le formulaire ouvert. */
  onTaskFormSaved(value: TaskFormValue): void {
    const editor = this.editor();
    if (editor?.kind === 'edit-task') {
      const task: Task = { ...value, id: editor.task.id };
      this.persist(
        this.taskService.updateTask(task.id, task, this.project().id),
        `Tâche « ${task.title} » modifiée`,
        this.taskForm(),
      );
    } else {
      const task: Task = { ...value, id: this.taskService.nextTaskId() };
      this.persist(
        this.taskService.addTask(this.project().id, task),
        `Tâche « ${task.title} » ajoutée`,
        this.taskForm(),
      );
    }
  }

  /**
   * RxJS : subscribe() déclenche la requête HTTP. Le Signal du service est déjà à jour quand `next` s'exécute
   * (la carte et la liste se rafraîchissent d'elles-mêmes) ; en cas d'erreur le formulaire reste ouvert avec son contenu.
   */
  private persist(request$: Observable<unknown>, successMessage: string, form?: { reset(): void }): void {
    this.saving.set(true);
    this.submitError.set(null);
    request$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.notifications.show(successMessage, 'success');
        form?.reset();
        this.closeEditor();
      },
      error: (error: Error) => {
        this.submitError.set(error.message);
        this.notifications.show(error.message, 'error', 5000);
      },
    });
  }

  selectProject(): void {
    this.projectSelected.emit(this.project());
  }

  onTaskStatusChange(event: { taskId: number; newStatus: TaskStatus; projectId?: number }): void {
    this.taskStatusChange.emit({
      taskId: event.taskId,
      newStatus: event.newStatus,
      projectId: event.projectId ?? this.project().id,
    });
  }

  onTaskDelete(event: { taskId: number; projectId?: number }): void {
    this.taskDelete.emit({
      taskId: event.taskId,
      projectId: event.projectId ?? this.project().id,
    });
  }
}
