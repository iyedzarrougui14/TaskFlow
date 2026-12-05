# TaskFlow (TP 6 : Template-driven et Reactive Forms)

Angular 22, standalone components, Tailwind CSS 4, Signals, RxJS.

## Run

```bash
npm install
npm start        # then open http://localhost:4200
```

Requires Node.js ^22.22.3, ^24.15.0 or >=26 (Angular 22 requirement).

## Structure

```
src/app/
├── core/services/project.service.ts      getProjects(): Observable<Project[]> using of()
├── shared/components/empty-state/        reusable "no result" block
└── features/projects/
    ├── models/                           task.model.ts, project.model.ts
    ├── data/projects.data.ts             PROJECTS (4 projects)
    └── components/
        ├── project-list/                 signals, computed filter, [(ngModel)], subscribe()
        ├── project-card/                 input.required(), output(), (click)
        └── task-list/                    input.required(), @if / @for, status styles
```

## TP 3 additions

- `shared/pipes/` : TruncatePipe, InitialsPipe, DeadlinePipe
- `shared/directives/` : HighlightDirective (`[appHighlight]`)
- French locale registered in `app.config.ts`
- Models/data enriched: Task.dueDate/description, Project.startDate/budget

## TP 4 — Composants imbriqués

- `TaskItem` (`features/projects/components/task-item/`) : `input.required()` pour `task`, `showAssignee`, `assigneeName` ; `output()` `taskStatusChange` et `taskDelete` ; `@switch` pour ▲ ● ▼ ; `HighlightDirective`, `OverdueDirective` (une tâche terminée n'est jamais en retard), `TooltipDirective`, pipes `truncate` et `deadline` ; `ngClass` (statut/priorité) et `ngStyle` (pastille d'échéance).
- `TaskList` : `@for … track task.id`, `@empty` (« Aucune tâche »), `showAssignee` transmis à `TaskItem`, ré-émission de l'événement avec `projectId`. Utilisé dans la vue par projet et la vue par utilisateur.
- Chaîne d'événements : `TaskItem → TaskList → ProjectCard → ProjectList`.
- `ProjectList` : projets dans un `signal`, chargés via `ProjectService.getProjects().subscribe(...)`, mis à jour avec `update()` de façon immuable (`utils/project.utils.ts`) ; la collection partagée du service est resynchronisée pour la vue « Par user ».
- `ProjectCard` : `computed()` pour tâches terminées, pourcentage d'avancement et couleur de la barre.
- Bonus : suppression d'une tâche, filtre par statut, `TaskStatusBadge` partagé.

Commandes : `npm install`, `npm start`, `npm test`.

## TP 5 — Services, injection de dépendances et HTTP

- Partie 1 : `ProjectService` / `UserService` ont un `id` aléatoire + log dans le constructeur (singleton `providedIn: 'root'`).
- Partie 2 : les données viennent d'un serveur `json-server` (`db.json`, port 3000) via `HttpClient` (`provideHttpClient()` dans `app.config.ts`). Chaque service expose les signals `loading` et `error`.

Lancer l'application (2 terminaux) :

```
npm run api     # API sur http://localhost:3000 (/projects, /users/1 ...)
npm start       # application sur http://localhost:4200
```

### TP 5 — Partie 3 (services partagés)

- `FavoritesService` : signal d'id favoris, `toggle`, `isFavorite`, `count` (computed). Bouton ★/☆ dans `ProjectCard`, compteur « Favoris (n) » dans le composant `Header`.
- `RecentProjectsService` : 5 derniers projets consultés (sans doublon), affichés dans la barre latérale `RecentProjects`.
- `NotificationService` : toasts affichés par `ToastContainer`.

## TP 6 — Template-driven Forms et Reactive Forms

| Élément | Emplacement |
|---|---|
| `ProjectForm` (Template-driven : `ngModel`, `ngForm`, `ngModelGroup`, `required`, `minlength`, `min`) | `features/projects/components/project-form/` |
| `TaskForm` (Reactive : `FormBuilder`, `FormGroup`, `Validators`, `patchValue`, `getRawValue`) | `features/tasks/components/task-form/` |
| Validateurs : `notBlank`, `dueDateNotInPast`, `doneRequiresDueDate` (groupe) | `shared/validators/task.validators.ts` |
| `FormField` (libellé, `*` obligatoire, ✓ valide, zone d'erreurs) + classes Tailwind par état | `shared/components/form-field/`, `shared/forms/field-state.ts` |
| `ProjectService.addProject` (POST) / `updateProject` (PATCH), `TaskService.addTask` / `updateTask` | `core/services/` |

- Communication : `input()` pour recevoir le projet/la tâche à modifier (le formulaire en fait une copie), `output()` `saved` / `cancelled`.
- `ProjectList` : bouton « Nouveau projet » → `ProjectForm`. `ProjectCard` : « Ajouter une tâche », « Modifier » (projet) ; `TaskItem` : « Modifier » (tâche) → `TaskForm`.
- Les services retournent des `Observable` (`catchError` + `throwError` avec message lisible) ; le Signal des projets est mis à jour avec `update()` (immuable) après la réponse du serveur → l'interface se rafraîchit sans rechargement.
- Les tâches étant imbriquées dans `db.json`, `addTask`/`updateTask` font un `PATCH /projects/:id` du tableau `tasks`.
- `json-server` 1.x ignore l'`id` envoyé au POST et génère un id texte : `ProjectService` garde des id numériques côté application et mémorise l'id du serveur pour les URL.
- Choix : une date d'échéance passée **inchangée** reste acceptée en modification (sinon une ancienne tâche ne serait plus éditable) ; toute nouvelle date passée est refusée.
- La règle de groupe « Terminé ⇒ échéance renseignée » est implémentée au niveau du `FormGroup` (l'échéance étant déjà obligatoire, elle double la règle du champ).

Tests : `npm test` (74 tests).
