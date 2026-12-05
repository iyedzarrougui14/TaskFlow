import { HttpTestingController } from '@angular/common/http/testing';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { flushApi, provideMockApi } from '../../../../testing/mock-api';
import { todayIso } from '../../../../shared/utils/date.utils';
import { Task } from '../../../projects/models/task.model';
import { TaskFormValue } from '../../models/task-form.model';
import { TaskForm } from './task-form';

@Component({
  imports: [TaskForm],
  template: `<app-task-form [task]="task()" projectName="Refonte" (saved)="saved.push($event)" (cancelled)="cancelled = true" />`,
})
class Host {
  task = signal<Task | null>(null);
  saved: TaskFormValue[] = [];
  cancelled = false;
}

const EXISTING: Task = {
  id: 3,
  title: 'Formulaire de contact',
  priority: 'Moyenne',
  status: 'En cours',
  assigneeId: 1,
  dueDate: '2020-01-01', // passée : doit rester modifiable
  description: 'Une description',
};

describe('TaskForm (reactive)', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;
  let form: TaskForm;
  const el = () => fixture.nativeElement as HTMLElement;
  const submitBtn = () => el().querySelector('button[type="submit"]') as HTMLButtonElement;

  async function settle() {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Host], providers: provideMockApi() }).compileComponents();
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    await settle();
    flushApi(TestBed.inject(HttpTestingController)); // utilisateurs
    await settle();
    form = fixture.debugElement.children[0].componentInstance as TaskForm;
  });

  it('valeurs par défaut et liste des utilisateurs issue du UserService', () => {
    expect(form.form.getRawValue()).toEqual({
      title: '', description: '', priority: 'Moyenne', status: 'En attente', dueDate: '', assigneeId: null,
    });
    const options = Array.from(el().querySelectorAll('select[formControlName="assigneeId"] option')).map((o) => o.textContent?.trim());
    expect(options).toEqual(['— Non assignée —', 'Amira Ben Salah', 'Youssef Trabelsi', 'Sarra Mansour', 'Karim Jlassi']);
    expect(submitBtn().textContent).toContain('Ajouter la tâche');
    expect(submitBtn().disabled).toBe(true);
  });

  it('règles de validation du titre et de la description', () => {
    const { title, description } = form.form.controls;
    title.setValue('ab');
    expect(title.hasError('minlength')).toBe(true);
    title.setValue('   ');
    expect(title.hasError('blank')).toBe(true);
    title.setValue('');
    expect(title.hasError('required')).toBe(true);
    title.setValue('Une tâche');
    expect(title.valid).toBe(true);

    description.setValue('x'.repeat(201));
    expect(description.hasError('maxlength')).toBe(true);
    description.setValue('x'.repeat(200));
    expect(description.valid).toBe(true);
  });

  it('date d’échéance : refuse le passé, accepte aujourd’hui', () => {
    const { dueDate } = form.form.controls;
    dueDate.setValue('2020-01-01');
    expect(dueDate.hasError('pastDate')).toBe(true);
    dueDate.setValue(todayIso());
    expect(dueDate.valid).toBe(true);
  });

  it('validation de groupe : « Terminé » sans date → message affiché', async () => {
    form.form.patchValue({ title: 'Une tâche', status: 'Terminé' });
    form.form.controls.status.markAsTouched();
    await settle();
    expect(form.form.errors).toEqual({ doneWithoutDueDate: true });
    expect(el().textContent).toContain('« Terminé » doit avoir une date d’échéance');

    form.form.patchValue({ dueDate: todayIso() });
    await settle();
    expect(form.form.errors).toBeNull();
  });

  it('affiche les erreurs seulement après interaction, avec le style rouge', async () => {
    expect(el().querySelector('[role="alert"]')).toBeNull();
    const title = el().querySelector('input[formControlName="title"]') as HTMLInputElement;
    title.dispatchEvent(new Event('blur'));
    await settle();
    expect(el().textContent).toContain('Le titre est obligatoire');
    expect(title.className).toContain('border-red-400');
  });

  it('soumission valide : émet les données nettoyées (sans champs facultatifs vides)', async () => {
    form.form.patchValue({ title: '  Ma tâche  ', priority: 'Haute', dueDate: todayIso() });
    await settle();
    expect(submitBtn().disabled).toBe(false);
    el().querySelector('form')!.dispatchEvent(new Event('submit'));
    expect(host.saved).toEqual([{ title: 'Ma tâche', priority: 'Haute', status: 'En attente', dueDate: todayIso() }]);
  });

  it('soumission invalide : rien n’est émis et toutes les erreurs apparaissent', async () => {
    form.onSubmit();
    await settle();
    expect(host.saved).toEqual([]);
    expect(el().textContent).toContain('Le titre est obligatoire');
    expect(el().textContent).toContain('La date d’échéance est obligatoire');
  });

  it('modification : patchValue préremplit, l’échéance passée inchangée reste valide, la tâche reçue n’est pas modifiée', async () => {
    host.task.set(EXISTING);
    await settle();
    expect(form.form.getRawValue()).toMatchObject({ title: 'Formulaire de contact', assigneeId: 1, dueDate: '2020-01-01', status: 'En cours' });
    expect(form.form.valid).toBe(true);
    expect(submitBtn().textContent).toContain('Modifier la tâche');

    form.form.controls.title.setValue('Autre titre');
    expect(EXISTING.title).toBe('Formulaire de contact');

    form.form.controls.dueDate.setValue('2020-01-02'); // autre date passée → refusée
    expect(form.form.controls.dueDate.hasError('pastDate')).toBe(true);
  });

  it('« Réinitialiser » restaure la tâche d’origine ; reset() revient aux valeurs par défaut', async () => {
    host.task.set(EXISTING);
    await settle();
    form.form.controls.title.setValue('Changé');
    form.onReset();
    expect(form.form.controls.title.value).toBe('Formulaire de contact');

    host.task.set(null);
    await settle();
    expect(form.form.controls.title.value).toBe('');
    form.form.controls.title.setValue('abc');
    form.reset();
    expect(form.form.getRawValue().title).toBe('');
    expect(form.form.pristine).toBe(true);
  });
});
