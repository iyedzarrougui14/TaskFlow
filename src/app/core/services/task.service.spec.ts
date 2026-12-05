import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Project } from '../../features/projects/models/project.model';
import { Task } from '../../features/projects/models/task.model';
import { flushApi, provideMockApi } from '../../testing/mock-api';
import { API_URL } from '../api.config';
import { ProjectService } from './project.service';
import { TaskService } from './task.service';

describe('ProjectService (TP6) et TaskService', () => {
  let http: HttpTestingController;
  let projects: ProjectService;
  let tasks: TaskService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: provideMockApi() });
    http = TestBed.inject(HttpTestingController);
    projects = TestBed.inject(ProjectService);
    tasks = TestBed.inject(TaskService);
    flushApi(http);
  });

  const newProject = (id: number): Project => ({
    id,
    name: 'Nouveau',
    description: 'Description du projet',
    status: 'En attente',
    startDate: '2027-01-01',
    budget: 1000,
    tasks: [],
  });

  it('addProject : POST /projects puis ajout immuable dans le Signal', () => {
    const before = projects.projects();
    const id = projects.nextProjectId();
    let result: Project | undefined;
    projects.addProject(newProject(id)).subscribe((p) => (result = p));

    const req = http.expectOne(`${API_URL}/projects`);
    expect(req.request.method).toBe('POST');
    req.flush({ ...newProject(id), id: String(id) }); // json-server renvoie l'id en texte

    expect(result?.id).toBe(id);
    expect(projects.projects().length).toBe(before.length + 1);
    expect(projects.projects()).not.toBe(before);
    expect(before.length).toBe(4); // ancienne liste intacte
  });

  it('json-server génère un id texte aléatoire au POST : les PATCH suivants utilisent cet id, l’application garde son id numérique', () => {
    const id = projects.nextProjectId();
    projects.addProject(newProject(id)).subscribe();
    http.expectOne(`${API_URL}/projects`).flush({ ...newProject(id), id: 'a3f2' }); // id ignoré/remplacé par le serveur

    expect(projects.projects().at(-1)?.id).toBe(id); // numérique côté application

    projects.updateProject(id, { ...newProject(id), name: 'Modifié' }).subscribe();
    const req = http.expectOne(`${API_URL}/projects/a3f2`); // et non /projects/5
    req.flush({ ...newProject(id), name: 'Modifié', id: 'a3f2' });
    expect(projects.projects().at(-1)?.name).toBe('Modifié');
  });

  it('au rechargement, un id non numérique du serveur reçoit le numéro suivant (ordre du serveur)', () => {
    projects.loadProjects();
    const raw = [{ ...newProject(1), id: '1' }, { ...newProject(0), id: 'a3f2' }, { ...newProject(0), id: 'b7c9' }];
    http.expectOne(`${API_URL}/projects`).flush(raw);
    expect(projects.projects().map((p) => p.id)).toEqual([1, 2, 3]);

    projects.updateProject(3, { ...raw[2], id: 3 }).subscribe();
    http.expectOne(`${API_URL}/projects/b7c9`).flush({ ...raw[2], id: 'b7c9' });
  });

  it('nextProjectId / nextTaskId ne réutilisent jamais un id déjà attribué', () => {
    expect(projects.nextProjectId()).toBe(5);
    expect(projects.nextProjectId()).toBe(6);
    expect(tasks.nextTaskId()).toBe(13);
    expect(tasks.nextTaskId()).toBe(14);
  });

  it('addProject : erreur HTTP → Observable en erreur avec un message lisible, Signal inchangé', () => {
    const count = projects.projects().length;
    let error: Error | undefined;
    projects.addProject(newProject(9)).subscribe({ error: (e) => (error = e) });
    http.expectOne(`${API_URL}/projects`).error(new ProgressEvent('error'), { status: 0 });

    expect(error?.message).toContain('Impossible d’ajouter le projet');
    expect(error?.message).toContain('npm run api');
    expect(projects.projects().length).toBe(count);
  });

  it('updateProject : PATCH /projects/:id (sans id dans le corps) et remplacement dans le Signal', () => {
    const original = projects.projects()[1];
    const updated: Project = { ...original, name: 'Renommé' };
    projects.updateProject(2, updated).subscribe();

    const req = http.expectOne(`${API_URL}/projects/2`);
    expect(req.request.method).toBe('PATCH');
    expect('id' in req.request.body).toBe(false);
    req.flush({ ...updated, id: '2' });

    expect(projects.projects()[1].name).toBe('Renommé');
    expect(projects.projects()[0]).toBe(projects.projects()[0]);
    expect(original.name).toBe('Application mobile'); // objet d'origine non modifié
  });

  it('addTask : PATCH du projet avec la tâche ajoutée à la fin', () => {
    const task: Task = { id: tasks.nextTaskId(), title: 'Nouvelle', priority: 'Haute', status: 'En attente', dueDate: '2027-01-01' };
    let result: Task | undefined;
    tasks.addTask(1, task).subscribe((t) => (result = t));

    const req = http.expectOne(`${API_URL}/projects/1`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body.tasks.length).toBe(6);
    expect(req.request.body.tasks.at(-1)).toEqual(task);
    req.flush({ ...req.request.body, id: '1' });

    expect(result).toEqual(task);
    expect(projects.projects()[0].tasks.at(-1)).toEqual(task);
    expect(projects.projects()[1].tasks.length).toBe(4);
  });

  it('updateTask : remplace la tâche dans le bon projet, sans toucher aux autres', () => {
    const original = projects.projects()[0].tasks.find((t) => t.id === 3)!;
    tasks.updateTask(3, { ...original, title: 'Titre modifié', assigneeId: undefined }).subscribe();

    const req = http.expectOne(`${API_URL}/projects/1`);
    expect(req.request.body.tasks.find((t: Task) => t.id === 3).title).toBe('Titre modifié');
    expect(req.request.body.tasks.length).toBe(5);
    req.flush({ ...req.request.body, id: '1' });

    expect(projects.projects()[0].tasks.find((t) => t.id === 3)?.title).toBe('Titre modifié');
    expect(original.title).toBe('Formulaire de contact');
  });

  it('addTask / updateTask : projet ou tâche introuvable → erreur', () => {
    const task: Task = { id: 99, title: 'X', priority: 'Basse', status: 'En attente' };
    let e1: Error | undefined;
    let e2: Error | undefined;
    tasks.addTask(404, task).subscribe({ error: (e) => (e1 = e) });
    tasks.updateTask(404, task).subscribe({ error: (e) => (e2 = e) });
    expect(e1?.message).toContain('introuvable');
    expect(e2?.message).toContain('introuvable');
    http.expectNone(`${API_URL}/projects/404`);
  });
});
