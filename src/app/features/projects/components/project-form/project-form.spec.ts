import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Project, ProjectFormValue } from '../../models/project.model';
import { ProjectForm } from './project-form';

@Component({
  imports: [ProjectForm],
  template: `<app-project-form [project]="project()" (saved)="saved.push($event)" (cancelled)="cancelled = true" />`,
})
class Host {
  project = signal<Project | null>(null);
  saved: ProjectFormValue[] = [];
  cancelled = false;
}

const PROJECT: Project = {
  id: 7,
  name: 'Refonte',
  description: 'Une description assez longue',
  status: 'En cours',
  startDate: '2026-09-01',
  budget: 15000,
  tasks: [],
};

describe('ProjectForm (template-driven)', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;
  const el = () => fixture.nativeElement as HTMLElement;
  const input = (name: string) => el().querySelector(`[name="${name}"]`) as HTMLInputElement;
  const submitBtn = () => el().querySelector('button[type="submit"]') as HTMLButtonElement;

  async function settle() {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }
  async function type(name: string, value: string) {
    const control = input(name);
    control.value = value;
    control.dispatchEvent(new Event('input'));
    control.dispatchEvent(new Event('change'));
    control.dispatchEvent(new Event('blur'));
    await settle();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Host] }).compileComponents();
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    await settle();
  });

  it('création : formulaire vide, bouton « Ajouter le projet » désactivé, aucune erreur affichée au départ', () => {
    expect(input('name').value).toBe('');
    expect(submitBtn().textContent).toContain('Ajouter le projet');
    expect(submitBtn().disabled).toBe(true);
    expect(el().querySelector('[role="alert"]')).toBeNull();
  });

  it('affiche le message adapté une fois le champ touché, puis l’état valide', async () => {
    await type('name', 'ab');
    expect(el().textContent).toContain('au moins 3 caractères');

    await type('name', '');
    expect(el().textContent).toContain('Le nom du projet est obligatoire');

    await type('name', 'Projet');
    expect(el().textContent).not.toContain('au moins 3 caractères');
    expect(el().querySelector('[title="Champ valide"]')).not.toBeNull();
  });

  it('budget : refuse 0 et les négatifs (supérieur à 0)', async () => {
    await type('budget', '0');
    expect(el().textContent).toContain('supérieur à 0');
    await type('budget', '250');
    expect(el().textContent).not.toContain('supérieur à 0');
  });

  it('ngModelGroup : chaque groupe a son propre état', async () => {
    const badges = () => Array.from(el().querySelectorAll('legend span')).map((s) => s.textContent?.trim());
    expect(badges()).toEqual(['à compléter', 'à compléter']);

    await type('budget', '100');
    expect(badges()).toEqual(['à compléter', '✓ complet']);
  });

  it('soumet des données valides, nettoyées, sans modifier l’état invalide', async () => {
    await type('name', '  Projet test  ');
    await type('description', 'Description suffisante');
    await type('status', 'En cours');
    await type('startDate', '2027-02-01');
    await type('budget', '1200');
    expect(submitBtn().disabled).toBe(false);

    el().querySelector('form')!.dispatchEvent(new Event('submit'));
    await settle();

    expect(host.saved).toEqual([
      { name: 'Projet test', description: 'Description suffisante', status: 'En cours', startDate: '2027-02-01', budget: 1200 },
    ]);
  });

  it('modification : préremplit avec une copie et affiche « Modifier le projet »', async () => {
    host.project.set(PROJECT);
    await settle();
    expect(input('name').value).toBe('Refonte');
    expect(input('budget').value).toBe('15000');
    expect(submitBtn().textContent).toContain('Modifier le projet');

    await type('name', 'Renommé');
    expect(PROJECT.name).toBe('Refonte'); // l'objet reçu n'est jamais modifié
  });

  it('reset() vide le formulaire et efface les états touched/dirty', async () => {
    await type('name', 'ab');
    const form = fixture.debugElement.children[0].componentInstance as ProjectForm;
    form.reset();
    await settle();
    expect(input('name').value).toBe('');
    expect(el().querySelector('[role="alert"]')).toBeNull();
  });

  it('Annuler émet cancelled', () => {
    const cancel = Array.from(el().querySelectorAll('button')).find((b) => b.textContent?.includes('Annuler'))!;
    cancel.click();
    expect(host.cancelled).toBe(true);
  });
});
