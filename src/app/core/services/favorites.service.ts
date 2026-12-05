import { Injectable, computed, signal } from '@angular/core';

/** Projets favoris : un seul état partagé par toute l'application (singleton). */
@Injectable({ providedIn: 'root' })
export class FavoritesService {
  /** Ensemble des id favoris. On ne le modifie jamais : on le remplace (mise à jour immuable). */
  private readonly ids = signal<ReadonlySet<number>>(new Set());

  /** Nombre de favoris, recalculé automatiquement. */
  readonly count = computed(() => this.ids().size);

  isFavorite(projectId: number): boolean {
    return this.ids().has(projectId);
  }

  toggle(projectId: number): void {
    this.ids.update((current) => {
      const next = new Set(current);
      if (next.has(projectId)) next.delete(projectId);
      else next.add(projectId);
      return next;
    });
  }

  remove(projectId: number): void {
    this.ids.update((current) => {
      const next = new Set(current);
      next.delete(projectId);
      return next;
    });
  }
}
