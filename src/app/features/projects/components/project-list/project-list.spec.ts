import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { flushApi, provideMockApi } from '../../../../testing/mock-api';
import { ProjectService } from '../../../../core/services/project.service';
import { FavoritesService } from '../../../../core/services/favorites.service';
import { RecentProjectsService } from '../../../../core/services/recent-projects.service';
import { ProjectCard } from '../project-card/project-card';
import { ProjectList } from './project-list';

describe('ProjectList', () => {
  async function setup() {
    await TestBed.configureTestingModule({ imports: [ProjectList], providers: provideMockApi() }).compileComponents();
    const fixture = TestBed.createComponent(ProjectList);
    fixture.detectChanges();
    flushApi(TestBed.inject(HttpTestingController)); // GET /projects (et /users des TaskList)
    fixture.detectChanges();
    flushApi(TestBed.inject(HttpTestingController));
    fixture.detectChanges();
    return fixture;
  }

  it('charge les projets via le service et filtre selon la recherche', async () => {
    const fixture = await setup();
    const component = fixture.componentInstance;

    expect(component.projects().length).toBeGreaterThanOrEqual(3);
    expect(component.filteredProjects().length).toBe(component.projects().length);

    component.searchTerm.set('mobile');
    expect(component.filteredProjects().map((p) => p.name)).toEqual(['Application mobile']);

    component.searchTerm.set('zzz');
    expect(component.filteredProjects()).toEqual([]);
  });

  it('met à jour la tâche de façon immuable et rafraîchit compteur + progression', async () => {
    const fixture = await setup();
    const component = fixture.componentInstance;
    const before = component.projects();
    const untouched = before[1];

    // Projet 1 : 2/5 terminées → on termine la tâche 3 → 3/5 (60 %)
    component.onTaskStatusChange({ taskId: 3, newStatus: 'Terminé', projectId: 1 });
    fixture.detectChanges(); // le service émet, la liste (abonnée) se met à jour

    const after = component.projects();
    expect(after).not.toBe(before);
    expect(after[0]).not.toBe(before[0]);
    expect(after[0].tasks.find((t) => t.id === 3)).not.toBe(before[0].tasks.find((t) => t.id === 3));
    expect(before[0].tasks.find((t) => t.id === 3)?.status).toBe('En cours'); // ancien objet intact
    expect(after[1]).toBe(untouched); // projets non concernés réutilisés

    const card = fixture.debugElement.query((d) => d.componentInstance instanceof ProjectCard);
    expect(card.componentInstance.completedTasksCount()).toBe(3);
    expect(card.componentInstance.completionRate()).toBeCloseTo(0.6);
    expect(fixture.nativeElement.textContent).toContain('3/5');
  });

  it('supprime une tâche du bon projet', async () => {
    const fixture = await setup();
    fixture.componentInstance.onTaskDelete({ taskId: 1, projectId: 1 });
    fixture.detectChanges();
    expect(fixture.componentInstance.projects()[0].tasks.some((t) => t.id === 1)).toBe(false);
  });

  it('supprime un projet : il disparaît aussi de la vue utilisateurs (état partagé du service)', async () => {
    const fixture = await setup();
    const service = TestBed.inject(ProjectService);

    fixture.componentInstance.onProjectDelete(1);
    fixture.detectChanges();

    expect(fixture.componentInstance.projects().some((p) => p.id === 1)).toBe(false);
    expect(service.projects().some((p) => p.id === 1)).toBe(false); // lu aussi par UserList
  });

  it('affiche « Chargement… » puis les projets, ou un message d’erreur avec « Réessayer »', async () => {
    await TestBed.configureTestingModule({ imports: [ProjectList], providers: provideMockApi() }).compileComponents();
    const fixture = TestBed.createComponent(ProjectList);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Chargement des projets');

    TestBed.inject(HttpTestingController).expectOne('http://localhost:3000/projects').error(new ProgressEvent('error'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('npm run api');
    expect(fixture.nativeElement.textContent).toContain('Réessayer');
  });

  it('le bouton ★/☆ bascule le favori (partagé avec l’en-tête) et change d’apparence', async () => {
    const fixture = await setup();
    const favorites = TestBed.inject(FavoritesService);
    const star = () => fixture.nativeElement.querySelector('button[aria-pressed]') as HTMLButtonElement;

    expect(star().textContent?.trim()).toBe('☆');
    star().click();
    fixture.detectChanges();

    expect(favorites.count()).toBe(1);
    expect(star().textContent?.trim()).toBe('★');
    expect(star().getAttribute('aria-pressed')).toBe('true');
  });

  it('sélectionner un projet l’ajoute aux projets récents', async () => {
    const fixture = await setup();
    fixture.componentInstance.onProjectSelected(fixture.componentInstance.projects()[1]);
    expect(TestBed.inject(RecentProjectsService).recent().map((p) => p.id)).toEqual([2]);
  });
});
