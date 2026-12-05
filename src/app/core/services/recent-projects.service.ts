import { Injectable, computed, inject, signal } from '@angular/core';
import { Project } from '../../features/projects/models/project.model';
import { ProjectService } from './project.service';

/** Derniers projets consultés : 5 maximum, sans doublon, le plus récent en premier. */
@Injectable({ providedIn: 'root' })
export class RecentProjectsService {
  static readonly MAX = 5;

  private readonly projectService = inject(ProjectService);
  private readonly ids = signal<number[]>([]);

  /** Projets complets retrouvés dans le service (un projet supprimé disparaît de la liste). */
  readonly recent = computed<Project[]>(() =>
    this.ids()
      .map((id) => this.projectService.projects().find((project) => project.id === id))
      .filter((project): project is Project => project !== undefined),
  );

  /** Appelé à l'ouverture (sélection) d'un projet. */
  add(projectId: number): void {
    this.ids.update((list) =>
      [projectId, ...list.filter((id) => id !== projectId)].slice(0, RecentProjectsService.MAX),
    );
  }
}
