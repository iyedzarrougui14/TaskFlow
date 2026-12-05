import { Injectable, signal } from '@angular/core';

export type NotificationType = 'success' | 'info' | 'error';

export interface AppNotification {
  id: number;
  message: string;
  type: NotificationType;
}

/** Messages temporaires (toasts) affichables depuis n'importe quel composant. */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private nextId = 0;
  readonly notifications = signal<AppNotification[]>([]);

  show(message: string, type: NotificationType = 'info', durationMs = 3000): void {
    const id = ++this.nextId;
    this.notifications.update((list) => [...list, { id, message, type }]);
    setTimeout(() => this.dismiss(id), durationMs);
  }

  dismiss(id: number): void {
    this.notifications.update((list) => list.filter((n) => n.id !== id));
  }
}
