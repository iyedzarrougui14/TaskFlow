import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { flushApi, provideMockApi } from '../../testing/mock-api';
import { ProjectService } from './project.service';
import { RecentProjectsService } from './recent-projects.service';

describe('RecentProjectsService', () => {
  function setup() {
    TestBed.configureTestingModule({ providers: provideMockApi() });
    const service = TestBed.inject(RecentProjectsService);
    flushApi(TestBed.inject(HttpTestingController));
    return service;
  }

  it('le plus récent d’abord, sans doublon', () => {
    const service = setup();
    service.add(1);
    service.add(2);
    service.add(1); // revient en tête, pas de doublon
    expect(service.recent().map((p) => p.id)).toEqual([1, 2]);
  });

  it('garde 5 projets maximum', () => {
    const service = setup();
    const projects = TestBed.inject(ProjectService).projects;
    projects.update((list) => [...list, ...[5, 6, 7].map((id) => ({ ...list[0], id }))]);

    [1, 2, 3, 4, 5, 6, 7].forEach((id) => service.add(id));

    expect(service.recent().map((p) => p.id)).toEqual([7, 6, 5, 4, 3]);
  });

  it('un projet supprimé disparaît de la liste', () => {
    const service = setup();
    service.add(1);
    service.add(2);
    TestBed.inject(ProjectService).deleteProject(1);
    expect(service.recent().map((p) => p.id)).toEqual([2]);
  });
});
