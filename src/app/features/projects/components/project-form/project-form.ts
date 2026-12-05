import { ChangeDetectorRef, Component, computed, effect, inject, input, output, viewChild } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { FormField } from '../../../../shared/components/form-field/form-field';
import { ControlLike, fieldState, inputClasses } from '../../../../shared/forms/field-state';
import { Project, ProjectFormValue, ProjectStatus } from '../../models/project.model';

/** Objet synchronisé avec les champs via [(ngModel)] : valeurs « vides » possibles tant que rien n'est saisi. */
interface ProjectModel {
  name: string;
  description: string;
  status: ProjectStatus | '';
  startDate: string;
  budget: number | null;
}

const emptyModel = (): ProjectModel => ({ name: '', description: '', status: '', startDate: '', budget: null });

let nextUid = 0;

/**
 * TP6 parties 1 et 5 : formulaire de projet en Template-driven Forms.
 *  - mode création : `project` absent → formulaire vide ;
 *  - mode modification : `project` reçu du parent → champs préremplis avec une COPIE (l'entrée n'est jamais modifiée).
 */
@Component({
  selector: 'app-project-form',
  imports: [FormsModule, FormField],
  templateUrl: './project-form.html',
})
export class ProjectForm {
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly form = viewChild.required<NgForm>('projectForm');

  /** Projet à modifier ; null/absent = création. */
  project = input<Project | null>(null);
  /** Requête HTTP en cours (géré par le parent) : affiche le spinner et bloque les boutons. */
  saving = input(false);
  /** Message d'erreur du dernier enregistrement (géré par le parent). */
  submitError = input<string | null>(null);

  /** Données validées, transmises au parent. */
  saved = output<ProjectFormValue>();
  cancelled = output<void>();

  readonly isEditMode = computed(() => this.project() !== null);
  readonly submitLabel = computed(() => (this.isEditMode() ? 'Modifier le projet' : 'Ajouter le projet'));
  readonly statuses: ProjectStatus[] = ['En attente', 'En cours', 'Terminé'];

  /** Objet `project` du formulaire (partie 1, question 1). */
  model: ProjectModel = emptyModel();

  readonly uid = `project-form-${nextUid++}`;
  readonly fieldState = (control: ControlLike | null | undefined) => fieldState(control);
  readonly inputClasses = inputClasses;

  constructor() {
    // Recopie le projet reçu à chaque changement de l'entrée : on ne branche jamais ngModel sur l'objet du parent.
    effect(() => {
      const project = this.project();
      this.model = project ? this.toModel(project) : emptyModel();
    });
  }

  /** Partie 1.4 : validation, affichage console, puis émission vers le parent. */
  onSubmit(form: NgForm): void {
    if (form.invalid) {
      form.control.markAllAsTouched(); // fait apparaître toutes les erreurs
      return;
    }
    const { name, description, status, startDate, budget } = this.model;
    const value: ProjectFormValue = {
      name: name.trim(),
      description: description.trim(),
      status: status as ProjectStatus,
      startDate,
      budget: Number(budget),
    };
    console.log('[ProjectForm] données saisies :', value);
    this.saved.emit(value);
  }

  /** Réinitialisation manuelle : formulaire vide (création) ou valeurs d'origine (modification). */
  onReset(form: NgForm): void {
    const project = this.project();
    this.model = project ? this.toModel(project) : emptyModel();
    form.resetForm();
  }

  /** À appeler par le parent après un enregistrement réussi (partie 1.4 : resetForm()). */
  reset(): void {
    this.model = emptyModel();
    this.form().resetForm();
    this.cdr.markForCheck();
  }

  private toModel(project: Project): ProjectModel {
    const { name, description, status, startDate, budget } = project;
    return { name, description, status, startDate, budget };
  }
}
