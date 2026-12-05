import { Task, TaskStatus } from './task.model';

export type ProjectStatus = TaskStatus;

export interface Project {
  id: number;
  name: string;
  description: string;
  status: ProjectStatus;
  startDate: string; // 'YYYY-MM-DD'
  budget: number; // TND
  tasks: Task[];
}

/** TP6 : données saisies dans ProjectForm (le parent y ajoute l'id et les tâches). */
export type ProjectFormValue = Pick<Project, 'name' | 'description' | 'status' | 'startDate' | 'budget'>;
