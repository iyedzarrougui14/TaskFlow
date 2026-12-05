import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Task } from '../../models/task.model';
import { TaskItem } from './task-item';

describe('TaskItem', () => {
  let fixture: ComponentFixture<TaskItem>;
  const base: Task = { id: 1, title: 'Test', priority: 'Haute', status: 'En attente', dueDate: '2020-01-01' };

  function render(task: Task, showAssignee = true, assigneeName: string | null = null) {
    fixture = TestBed.createComponent(TaskItem);
    fixture.componentRef.setInput('task', task);
    fixture.componentRef.setInput('showAssignee', showAssignee);
    fixture.componentRef.setInput('assigneeName', assigneeName);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(() => TestBed.configureTestingModule({ imports: [TaskItem] }).compileComponents());

  it('affiche le symbole de priorité via @switch', () => {
    expect(render({ ...base, priority: 'Haute' }).textContent).toContain('▲');
    expect(render({ ...base, priority: 'Moyenne' }).textContent).toContain('●');
    expect(render({ ...base, priority: 'Basse' }).textContent).toContain('▼');
  });

  it('affiche la description seulement si elle existe', () => {
    expect(render(base).querySelector('[data-description]')).toBeNull();
    expect(render({ ...base, description: 'Une description' }).textContent).toContain('Une description');
  });

  it('signale une tâche en retard mais pas une tâche terminée', () => {
    expect(render(base).querySelector('li')!.className).toContain('bg-red-50!');
    expect(render({ ...base, status: 'Terminé' }).querySelector('li')!.className).not.toContain('bg-red-50!');
  });

  it('émet taskStatusChange en suivant le cycle En attente → En cours → Terminé → En attente', () => {
    const emitted: string[] = [];
    for (const status of ['En attente', 'En cours', 'Terminé'] as const) {
      render({ ...base, status });
      fixture.componentInstance.taskStatusChange.subscribe((e) => emitted.push(e.newStatus));
      (fixture.nativeElement.querySelector('button') as HTMLButtonElement).click();
    }
    expect(emitted).toEqual(['En cours', 'Terminé', 'En attente']);
  });

  it('au survol, la fin de la description prolonge le texte tronqué sans le répéter', () => {
    const el = render({ ...base, description: 'Créer les maquettes haute fidélité de la page' });
    fixture.componentRef.setInput('descriptionLimit', 20);
    fixture.detectChanges();
    const p = el.querySelector('[data-description]') as HTMLElement;
    expect(p.textContent).toBe('Créer les maquettes…');
    p.dispatchEvent(new Event('mouseenter'));
    expect(p.querySelector('span:not(.group-hover\\:hidden)')?.textContent).toBe(' haute fidélité de la page');
    p.dispatchEvent(new Event('mouseleave'));
    expect(p.querySelectorAll('span').length).toBe(1);
  });

  it('affiche ou masque l’assigné selon showAssignee', () => {
    expect(render(base, true, 'Amira').textContent).toContain('Amira');
    expect(render(base, true, null).textContent).toContain('Non assignée');
    expect(render(base, false, 'Amira').textContent).not.toContain('Amira');
  });

  it('émet taskDelete', () => {
    render(base);
    let id = 0;
    fixture.componentInstance.taskDelete.subscribe((e) => (id = e.taskId));
    (fixture.nativeElement.querySelector('button[title="Supprimer la tâche"]') as HTMLButtonElement).click();
    expect(id).toBe(1);
  });
});
