import { Task } from '../../projects/models/task.model';

/** Données validées émises par TaskForm : une tâche sans identifiant (c'est le parent qui le fournit). */
export type TaskFormValue = Omit<Task, 'id'>;
