import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { flushApi, provideMockApi } from '../../testing/mock-api';
import { API_URL } from '../api.config';
import { ProjectService } from './project.service';
import { UserService } from './user.service';

describe('ProjectService', () => {
  let http: HttpTestingController;

  function setup() {
    TestBed.configureTestingModule({ providers: provideMockApi() });
    http = TestBed.inject(HttpTestingController);
    return TestBed.inject(ProjectService);
  }

  it('charge les projets avec GET /projects (loading puis données, id convertis en nombres)', () => {
    const service = setup();
    expect(service.loading()).toBe(true);
    expect(service.projects()).toEqual([]);

    flushApi(http);

    expect(service.loading()).toBe(false);
    expect(service.error()).toBeNull();
    expect(service.projects().length).toBe(4);
    expect(service.projects()[0].id).toBe(1); // "1" -> 1
  });

  it('expose un message dans error si le serveur est injoignable', () => {
    const service = setup();
    http.expectOne(`${API_URL}/projects`).error(new ProgressEvent('error'));

    expect(service.loading()).toBe(false);
    expect(service.error()).toContain('npm run api');
    expect(service.projects()).toEqual([]);
  });

  it('relance la requête avec loadProjects() (bouton Réessayer)', () => {
    const service = setup();
    http.expectOne(`${API_URL}/projects`).error(new ProgressEvent('error'));

    service.loadProjects();
    expect(service.loading()).toBe(true);
    expect(service.error()).toBeNull();
    flushApi(http);
    expect(service.projects().length).toBe(4);
  });

  it('updates a task in the one shared project collection', () => {
    const service = setup();
    flushApi(http);

    service.updateTaskStatus(1, 'En cours', 1);

    expect(service.projects()[0].tasks.find((task) => task.id === 1)?.status).toBe('En cours');
    expect(service.projects()[1].tasks.find((task) => task.id === 6)?.status).toBe('Terminé');
  });

  it('deletes a task from the shared project collection', () => {
    const service = setup();
    flushApi(http);

    service.deleteTask(1, 1);

    expect(service.projects()[0].tasks.some((task) => task.id === 1)).toBe(false);
    expect(service.projects()[0].tasks.length).toBe(4);
  });

  it('deletes a whole project', () => {
    const service = setup();
    flushApi(http);

    service.deleteProject(1);

    expect(service.projects().length).toBe(3);
    expect(service.projects().some((project) => project.id === 1)).toBe(false);
  });

  it('is a singleton: the same instance (same id) is injected everywhere', () => {
    setup();
    expect(TestBed.inject(ProjectService)).toBe(TestBed.inject(ProjectService));
    expect(TestBed.inject(UserService)).toBe(TestBed.inject(UserService));
    expect(TestBed.inject(ProjectService).id).toBe(TestBed.inject(ProjectService).id);
  });
});
