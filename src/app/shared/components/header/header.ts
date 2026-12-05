import { Component, inject } from '@angular/core';
import { FavoritesService } from '../../../core/services/favorites.service';

@Component({
  selector: 'app-header',
  templateUrl: './header.html',
})
export class Header {
  /** Même instance que dans ProjectCard (singleton) : le compteur se met à jour tout seul. */
  readonly favorites = inject(FavoritesService);
}
