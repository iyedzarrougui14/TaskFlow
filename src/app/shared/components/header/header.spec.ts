import { TestBed } from '@angular/core/testing';
import { FavoritesService } from '../../../core/services/favorites.service';
import { Header } from './header';

describe('Header', () => {
  it('affiche « Favoris (n) » et se met à jour quand un favori change', () => {
    const fixture = TestBed.createComponent(Header);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Favoris (0)');

    TestBed.inject(FavoritesService).toggle(1);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Favoris (1)');
  });
});
