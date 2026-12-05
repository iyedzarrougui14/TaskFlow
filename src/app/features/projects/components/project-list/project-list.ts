import { Component, computed, DestroyRef, inject, OnInit, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { FavoritesService } from '../../../../core/services/favorites.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { RecentProjectsService } from '../../../../core/services/recent-projects.service';
import { ProjectService } from '../../../../core/services/project.service';
import { EmptyState } from '../../../../shared/components/empty-state/empty-state';
import { finalize } from 'rxjs';
import { Project, ProjectFormValue } from '../../models/project.model';
import { TaskStatus } from '../../models/task.model';
import { ProjectCard } from '../project-card/project-card';
import { ProjectForm } from '../project-form/project-form';

@Component({
  selector: 'app-project-list',
  imports: [FormsModule, ProjectCard, ProjectForm, EmptyState],
  templateUrl: './project-list.html',
})
export class ProjectList implements OnInit {
  private readonly projectService = inject(ProjectService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly recentProjects = inject(RecentProjectsService);
  private readonly favorites = inject(FavoritesService);
  private readonly notifications = inject(NotificationService);

  constructor() {
    console.log(`[ProjectList] ProjectService id = ${this.projectService.id}`);
  }

  /** TP5 partie 2 : état du chargement HTTP, fourni par le service. */
  loading = this.projectService.loading;
  error = this.projectService.error;

  /** Les projets sont conservés dans un Signal local. */
  projects = signal<Project[]>([]);
  searchTerm = signal('');
  selectedProject = signal<Project | null>(null);

  /** TP6 : formulaire « Nouveau projet » visible ou non, état de l'enregistrement et erreur éventuelle. */
  showForm = signal(false);
  saving = signal(false);
  submitError = signal<string | null>(null);
  private readonly projectForm = viewChild(ProjectForm);

  filteredProjects = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    return this.projects().filter((project) => project.name.toLowerCase().includes(term));
  });

  ngOnInit(): void {
    // Récupération via le service (Observable) + subscribe : la liste suit automatiquement le service.
    this.projectService
      .getProjects()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((projects) => this.projects.set(projects));
  }

  openForm(): void {
    this.submitError.set(null);
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.submitError.set(null);
  }

  /**
   * output() de ProjectForm : on construit le projet (id + liste de tâches vide) puis on l'envoie au serveur.
   * Le service met à jour le Signal des projets : la liste se rafraîchit sans recharger la page.
   */
  onProjectCreated(value: ProjectFormValue): void {
    const project: Project = { id: this.projectService.nextProjectId(), ...value, tasks: [] };
    this.saving.set(true);
    this.submitError.set(null);
    this.projectService
      .addProject(project)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (created) => {
          this.notifications.show(`Projet « ${created.name} » ajouté`, 'success');
          this.projectForm()?.reset(); // resetForm() : le formulaire est vidé avant d'être refermé
          this.closeForm();
        },
        error: (error: Error) => {
          this.submitError.set(error.message); // le formulaire reste ouvert avec les données saisies
          this.notifications.show(error.message, 'error', 5000);
        },
      });
  }

  retry(): void {
    this.projectService.loadProjects();
  }

  onProjectSelected(project: Project): void {
    this.selectedProject.set(project);
    this.recentProjects.add(project.id); // alimente la barre latérale « Récemment consultés »
  }

  /** L'état vit dans le service : on lui délègue, aucune synchronisation à faire ici. */
  onTaskStatusChange(event: { taskId: number; newStatus: TaskStatus; projectId?: number }): void {
    this.projectService.updateTaskStatus(event.taskId, event.newStatus, event.projectId);
  }

  onTaskDelete(event: { taskId: number; projectId?: number }): void {
    this.projectService.deleteTask(event.taskId, event.projectId);
  }

  onProjectDelete(projectId: number): void {
    if (this.selectedProject()?.id === projectId) this.selectedProject.set(null);
    const name = this.projects().find((p) => p.id === projectId)?.name;
    this.projectService.deleteProject(projectId);
    this.favorites.remove(projectId);
    this.notifications.show(`Projet « ${name} » supprimé`, 'info');
  }
}
