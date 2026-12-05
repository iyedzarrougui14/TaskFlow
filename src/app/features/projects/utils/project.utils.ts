import { Project } from '../models/project.model';
import { TaskStatus } from '../models/task.model';

/**
 * Fonctions pures et immuables : elles ne modifient jamais les objets reçus,
 * elles créent un nouveau projet (et une nouvelle tâche) uniquement pour ce qui change.
 * Si les ids de tâches ne sont pas uniques entre projets, `projectId` cible le bon projet.
 */
export function withTaskStatus(
  projects: Project[],
  taskId: number,
  newStatus: TaskStatus,
  projectId?: number,
): Project[] {
  return projects.map((project) => {
    if (projectId !== undefined && project.id !== projectId) return project;
    if (!project.tasks.some((task) => task.id === taskId)) return project;
    return {
      ...project,
      tasks: project.tasks.map((task) => (task.id === taskId ? { ...task, status: newStatus } : task)),
    };
  });
}

export function withoutTask(projects: Project[], taskId: number, projectId?: number): Project[] {
  return projects.map((project) => {
    if (projectId !== undefined && project.id !== projectId) return project;
    if (!project.tasks.some((task) => task.id === taskId)) return project;
    return { ...project, tasks: project.tasks.filter((task) => task.id !== taskId) };
  });
}

/** TP6 : ajoute un projet à la fin de la liste (nouvelle liste, l'ancienne n'est pas modifiée). */
export function withProjectAdded(projects: Project[], project: Project): Project[] {
  return [...projects, project];
}

/** TP6 : remplace le projet `id` par `project` (les autres projets gardent la même référence). */
export function withProjectReplaced(projects: Project[], id: number, project: Project): Project[] {
  return projects.map((existing) => (existing.id === id ? project : existing));
}
