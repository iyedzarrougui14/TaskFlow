import { inject, Injectable } from '@angular/core';
import { map, Observable, throwError } from 'rxjs';
import { Project } from '../../features/projects/models/project.model';
import { Task } from '../../features/projects/models/task.model';
import { ProjectService } from './project.service';

/**
 * TP6 : opérations sur les tâches.
 * Dans db.json les tâches sont imbriquées dans leur projet (`projects[].tasks`) : il n'existe pas de route /tasks.
 * Ajouter ou modifier une tâche revient donc à modifier le tableau `tasks` du projet (PATCH /projects/:id),
 * ce que fait ProjectService.updateProject(), qui met aussi à jour le Signal partagé.
 */
@Injectable({ providedIn: 'root' })
export class TaskService {
  private readonly projectService = inject(ProjectService);

  private lastTaskId = 0;

  /** Prochain identifiant de tâche : les ids sont uniques sur l'ensemble des projets. */
  nextTaskId(): number {
    const ids = this.projectService.projects().flatMap((project) => project.tasks.map((task) => task.id));
    this.lastTaskId = Math.max(this.lastTaskId, ...ids) + 1;
    return this.lastTaskId;
  }

  /** Ajoute `task` à la fin des tâches du projet `projectId`. */
  addTask(projectId: number, task: Task): Observable<Task> {
    const project = this.findProject((p) => p.id === projectId);
    if (!project) return throwError(() => new Error(`Projet ${projectId} introuvable.`));

    return this.projectService
      .updateProject(projectId, { ...project, tasks: [...project.tasks, task] })
      .pipe(map(() => task));
  }

  /**
   * Remplace la tâche `id` par `task`. `projectId` est facultatif : sans lui, on cherche le projet qui contient la tâche.
   */
  updateTask(id: number, task: Task, projectId?: number): Observable<Task> {
    const project = this.findProject(
      (p) => (projectId === undefined || p.id === projectId) && p.tasks.some((t) => t.id === id),
    );
    if (!project) return throwError(() => new Error(`Tâche ${id} introuvable.`));

    const updated: Task = { ...task, id };
    const tasks = project.tasks.map((existing) => (existing.id === id ? updated : existing));
    return this.projectService.updateProject(project.id, { ...project, tasks }).pipe(map(() => updated));
  }

  private findProject(predicate: (project: Project) => boolean): Project | undefined {
    return this.projectService.projects().find(predicate);
  }
}
