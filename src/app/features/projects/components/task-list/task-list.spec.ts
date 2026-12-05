import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { flushApi, provideMockApi } from '../../../../testing/mock-api';
import { Task } from '../../models/task.model';
import { TaskList } from './task-list';

const TASKS: Task[] = [
  { id: 1, title: 'A', priority: 'Haute', status: 'En attente', assigneeId: 1 },
  { id: 2, title: 'B', priority: 'Basse', status: 'Terminé', assigneeId: 2 },
];

describe('TaskList', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [TaskList], providers: provideMockApi() }).compileComponents());

  function create(tasks: Task[], showAssignee = true) {
    const fixture = TestBed.createComponent(TaskList);
    fixture.componentRef.setInput('tasks', tasks);
    fixture.componentRef.setInput('showAssignee', showAssignee);
    fixture.componentRef.setInput('projectId', 7);
    fixture.detectChanges();
    flushApi(TestBed.inject(HttpTestingController)); // réponse du faux serveur (GET /users)
    fixture.detectChanges();
    return fixture;
  }

  it('rend un TaskItem par tâche et affiche « Aucune tâche » si vide', () => {
    expect(create(TASKS).nativeElement.querySelectorAll('app-task-item').length).toBe(2);
    expect(create([]).nativeElement.textContent).toContain('Aucune tâche');
  });

  it('affiche le nom de l’assigné seulement si showAssignee est vrai', () => {
    expect(create(TASKS, true).nativeElement.textContent).toContain('Amira Ben Salah');
    expect(create(TASKS, false).nativeElement.textContent).not.toContain('Amira Ben Salah');
  });

  it('remonte l’événement avec taskId, newStatus et projectId', () => {
    const fixture = create(TASKS);
    let received: unknown;
    fixture.componentInstance.taskStatusChange.subscribe((e) => (received = e));
    (fixture.nativeElement.querySelector('app-task-item button') as HTMLButtonElement).click();
    expect(received).toEqual({ taskId: 1, newStatus: 'En cours', projectId: 7 });
  });

  it('filtre par statut', () => {
    const fixture = create(TASKS);
    fixture.componentInstance.statusFilter.set('Terminé');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('app-task-item').length).toBe(1);
  });
});
