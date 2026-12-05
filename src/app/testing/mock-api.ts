import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { API_URL } from '../core/api.config';
import { PROJECTS } from '../features/projects/data/projects.data';
import { USERS } from '../features/users/data/users.data';

/** Faux serveur HTTP pour les tests (aucun vrai json-server nécessaire). */
export const provideMockApi = () => [provideHttpClient(), provideHttpClientTesting()];

/** Répond aux requêtes en attente comme json-server 1.x le fait : id en texte. */
export function flushApi(http: HttpTestingController): void {
  http.match(`${API_URL}/projects`).forEach((req) =>
    req.flush(structuredClone(PROJECTS).map((p) => ({ ...p, id: String(p.id) }))),
  );
  http.match(`${API_URL}/users`).forEach((req) =>
    req.flush(structuredClone(USERS).map((u) => ({ ...u, id: String(u.id) }))),
  );
}
