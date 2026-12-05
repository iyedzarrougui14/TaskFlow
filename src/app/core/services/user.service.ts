import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { catchError, map, Observable, of } from 'rxjs';
import { User } from '../../features/users/models/user.model';
import { API_URL } from '../api.config';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);

  /** TP5 : identifiant aléatoire pour vérifier le singleton. */
  readonly id = Math.random().toString(36).slice(2, 8);

  readonly users = signal<User[]>([]);
  /** TP5 partie 2 : état de chargement et d'erreur, affichables dans les composants. */
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  private readonly users$ = toObservable(this.users);

  constructor() {
    console.log(`[UserService] instance créée, id = ${this.id}`);
    this.loadUsers();
  }

  /** GET /users : une seule requête pour toute l'application. */
  loadUsers(): void {
    this.loading.set(true);
    this.error.set(null);
    this.http.get<User[]>(`${API_URL}/users`).subscribe({
      // json-server 1.x renvoie des id en texte ("1") : on les remet en nombre
      next: (users) => {
        this.users.set(users.map((user) => ({ ...user, id: Number(user.id) })));
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger les utilisateurs. Le serveur (npm run api) est-il lancé ?');
        this.loading.set(false);
      },
    });
  }

  getUsers(): Observable<User[]> {
    return this.users$;
  }

  /** GET /users/:id */
  getUserById(id: number): Observable<User | undefined> {
    return this.http.get<User>(`${API_URL}/users/${id}`).pipe(
      map((user) => ({ ...user, id: Number(user.id) })),
      catchError(() => of(undefined)),
    );
  }
}
