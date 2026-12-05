import { ChangeDetectorRef, Component, computed, effect, inject, input, output, untracked } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { UserService } from '../../../../core/services/user.service';
import { FormField } from '../../../../shared/components/form-field/form-field';
import { fieldState, inputClasses } from '../../../../shared/forms/field-state';
import { dueDateNotInPast, doneRequiresDueDate, notBlank } from '../../../../shared/validators/task.validators';
import { Task, TaskPriority, TaskStatus } from '../../../projects/models/task.model';
import { TaskFormValue } from '../../models/task-form.model';

let nextUid = 0;

/**
 * TP6 parties 3, 4 et 6 : formulaire de tâche en Reactive Forms.
 *  - création : `task` absent → valeurs par défaut ;
 *  - modification : `task` reçu → patchValue() préremplit le formulaire (l'objet reçu n'est jamais modifié).
 */
@Component({
  selector: 'app-task-form',
  imports: [ReactiveFormsModule, FormField],
  templateUrl: './task-form.html',
})
export class TaskForm {
  private readonly fb = inject(FormBuilder);
  private readonly cdr = inject(ChangeDetectorRef);
  /** Liste des utilisateurs assignables (UserService, signal déjà chargé une fois pour toute l'application). */
  readonly users = inject(UserService).users;

  /** Tâche à modifier ; null/absent = création. */
  task = input<Task | null>(null);
  /** Nom du projet concerné, affiché dans l'en-tête. */
  projectName = input<string>('');
  saving = input(false);
  submitError = input<string | null>(null);

  saved = output<TaskFormValue>();
  cancelled = output<void>();

  readonly isEditMode = computed(() => this.task() !== null);
  readonly submitLabel = computed(() => (this.isEditMode() ? 'Modifier la tâche' : 'Ajouter la tâche'));

  readonly priorities: TaskPriority[] = ['Haute', 'Moyenne', 'Basse'];
  readonly statuses: TaskStatus[] = ['En attente', 'En cours', 'Terminé'];
  readonly descriptionMax = 200;

  readonly uid = `task-form-${nextUid++}`;

  /** Valeurs initiales (partie 3.2). */
  private readonly defaults = {
    title: '',
    description: '',
    priority: 'Moyenne' as TaskPriority,
    status: 'En attente' as TaskStatus,
    dueDate: '',
    assigneeId: null as number | null,
  };

  /** FormGroup construit avec FormBuilder ; validateurs de champs (parties 3 et 4) + validateur de groupe (4.3). */
  readonly form = this.fb.nonNullable.group(
    {
      title: [this.defaults.title, [Validators.required, Validators.minLength(3), notBlank()]],
      description: [this.defaults.description, [Validators.maxLength(this.descriptionMax)]],
      priority: [this.defaults.priority, [Validators.required]],
      status: [this.defaults.status, [Validators.required]],
      // En modification, une échéance passée laissée inchangée reste valide (voir dueDateNotInPast).
      dueDate: [this.defaults.dueDate, [Validators.required, dueDateNotInPast(() => this.task()?.dueDate)]],
      assigneeId: [this.defaults.assigneeId], // facultatif
    },
    { validators: [doneRequiresDueDate] },
  );

  readonly fieldState = (control: AbstractControl | null) => fieldState(control);
  readonly inputClasses = inputClasses;

  constructor() {
    // Partie 6 : à chaque changement de la tâche reçue, on préremplit (patchValue) ou on remet les valeurs par défaut.
    effect(() => {
      const task = this.task();
      untracked(() => this.restore(task));
    });
  }

  /** Message de la règle de groupe, affiché quand l'utilisateur a touché l'un des deux champs concernés. */
  get showGroupError(): boolean {
    const { status, dueDate } = this.form.controls;
    return !!this.form.errors?.['doneWithoutDueDate'] && (status.touched || dueDate.touched || dueDate.dirty || status.dirty);
  }

  /** Partie 3.5 : validité, lecture des données (getRawValue), affichage console, puis émission au parent. */
  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const raw = this.form.getRawValue();
    const value: TaskFormValue = {
      title: raw.title.trim(),
      priority: raw.priority,
      status: raw.status,
      dueDate: raw.dueDate,
      ...(raw.description.trim() ? { description: raw.description.trim() } : {}),
      ...(raw.assigneeId !== null ? { assigneeId: Number(raw.assigneeId) } : {}),
    };
    console.log('[TaskForm] données saisies :', value);
    this.saved.emit(value);
  }

  /** Remet le formulaire à son état initial : valeurs par défaut (création) ou tâche d'origine (modification). */
  onReset(): void {
    this.restore(this.task());
  }

  /** À appeler par le parent après un enregistrement réussi. */
  reset(): void {
    this.form.reset(this.defaults);
    this.cdr.markForCheck();
  }

  /** Valeurs par défaut, puis préremplissage avec patchValue() si on modifie une tâche existante (lecture seule). */
  private restore(task: Task | null): void {
    this.form.reset(this.defaults);
    if (!task) return;
    this.form.patchValue({
      title: task.title,
      description: task.description ?? '',
      priority: task.priority,
      status: task.status,
      dueDate: task.dueDate ?? '',
      assigneeId: task.assigneeId ?? null,
    });
  }
}
