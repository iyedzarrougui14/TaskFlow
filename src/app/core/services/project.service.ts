import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { catchError, map, Observable, tap, throwError } from 'rxjs';
import { Project } from '../../features/projects/models/project.model';
import { TaskStatus } from '../../features/projects/models/task.model';
import { API_URL } from '../api.config';
import {
  withoutTask,
  withProjectAdded,
  withProjectReplaced,
  withTaskStatus,
} from '../../features/projects/utils/project.utils';

@Injectable({ providedIn: 'root' })
export class ProjectService {
  /** TP5 : identifiant aléatoire pour prouver qu'il n'existe qu'une seule instance (singleton). */
  readonly id = Math.random().toString(36).slice(2, 8);

  private readonly http = inject(HttpClient);

  /** One shared source of truth used by both the project and user views. */
  readonly projects = signal<Project[]>([]);
  /** TP5 partie 2 : état de chargement et d'erreur, affichables dans les composants. */
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  /** Flux des projets : tout abonné reçoit la valeur actuelle puis chaque changement du signal. */
  private readonly projects$ = toObservable(this.projects);

  constructor() {
    console.log(`[ProjectService] instance créée, id = ${this.id}`);
    this.loadProjects();
  }

  /** GET /projects : une seule requête pour toute l'application. */
  loadProjects(): void {
    this.loading.set(true);
    this.error.set(null);
    this.http.get<Project[]>(`${API_URL}/projects`).subscribe({
      next: (projects) => {
        this.projects.set(this.fromServer(projects));
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger les projets. Le serveur (npm run api) est-il lancé ?');
        this.loading.set(false);
      },
    });
  }

  getProjects(): Observable<Project[]> {
    return this.projects$;
  }

  /**
   * json-server 1.x renvoie des id en texte ("1") et GÉNÈRE lui-même l'id des nouveaux éléments (texte aléatoire,
   * l'id envoyé dans le POST est ignoré). L'application, elle, travaille avec des id numériques :
   * on garde donc ici la correspondance « id numérique de l'application → id texte du serveur » pour les URL.
   */
  private readonly serverIds = new Map<number, string>();

  /** Convertit les projets reçus : id numériques ; un id non numérique reçoit le numéro suivant (ordre du serveur). */
  private fromServer(projects: Project[]): Project[] {
    this.serverIds.clear();
    const isNumeric = (id: unknown) => /^\d+$/.test(String(id));
    let last = Math.max(0, ...projects.filter((p) => isNumeric(p.id)).map((p) => Number(p.id)));
    return projects.map((project) => {
      const id = isNumeric(project.id) ? Number(project.id) : ++last;
      if (String(project.id) !== String(id)) this.serverIds.set(id, String(project.id));
      return { ...project, id };
    });
  }

  /** URL d'un projet : utilise l'id du serveur s'il diffère de l'id numérique. */
  private urlOf(id: number): string {
    return `${API_URL}/projects/${this.serverIds.get(id) ?? id}`;
  }

  /** Plus grand id attribué pendant la session : évite de réutiliser l'id d'un projet supprimé localement. */
  private lastProjectId = 0;

  /** Prochain identifiant libre (db.json utilise des entiers). */
  nextProjectId(): number {
    this.lastProjectId = Math.max(this.lastProjectId, ...this.projects().map((p) => p.id)) + 1;
    return this.lastProjectId;
  }

  /**
   * TP6 : POST /projects.
   * Le Signal n'est mis à jour qu'après la réponse du serveur (pas de projet « fantôme » si la requête échoue).
   */
  addProject(project: Project): Observable<Project> {
    return this.http.post<Project>(`${API_URL}/projects`, { ...project, tasks: project.tasks ?? [] }).pipe(
      map((created) => {
        if (String(created.id) !== String(project.id)) this.serverIds.set(project.id, String(created.id));
        return { ...created, id: project.id };
      }),
      tap((created) => this.projects.update((projects) => withProjectAdded(projects, created))),
      catchError((error) => this.fail('Impossible d’ajouter le projet', error)),
    );
  }

  /** TP6 : PATCH /projects/:id, puis remplacement immuable du projet dans le Signal. */
  updateProject(id: number, project: Project): Observable<Project> {
    const { id: _id, ...body } = project; // l'id est dans l'URL, pas dans le corps
    return this.http.patch<Project>(this.urlOf(id), body).pipe(
      map((updated) => ({ ...updated, id })),
      tap((updated) => this.projects.update((projects) => withProjectReplaced(projects, id, updated))),
      catchError((error) => this.fail('Impossible de modifier le projet', error)),
    );
  }

  /** RxJS : transforme une erreur HTTP en erreur lisible, relancée à l'abonné (qui affiche le message). */
  private fail(message: string, error: HttpErrorResponse): Observable<never> {
    console.error(`[ProjectService] ${message}`, error);
    const detail =
      error.status === 0
        ? 'le serveur est injoignable (npm run api est-il lancé ?)'
        : `erreur ${error.status} du serveur`;
    return throwError(() => new Error(`${message} : ${detail}.`));
  }

  updateTaskStatus(taskId: number, newStatus: TaskStatus, projectId?: number): void {
    this.projects.update((projects) => withTaskStatus(projects, taskId, newStatus, projectId));
  }

  deleteProject(projectId: number): void {
    this.projects.update((projects) => projects.filter((project) => project.id !== projectId));
  }

  deleteTask(taskId: number, projectId?: number): void {
    this.projects.update((projects) => withoutTask(projects, taskId, projectId));
  }
}
