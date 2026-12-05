import { Component, inject } from '@angular/core';
import { FavoritesService } from '../../../../core/services/favorites.service';
import { RecentProjectsService } from '../../../../core/services/recent-projects.service';

@Component({
  selector: 'app-recent-projects',
  templateUrl: './recent-projects.html',
})
export class RecentProjects {
  readonly recentProjects = inject(RecentProjectsService);
  readonly favorites = inject(FavoritesService);
}
