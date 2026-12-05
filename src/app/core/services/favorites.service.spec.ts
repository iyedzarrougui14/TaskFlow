import { TestBed } from '@angular/core/testing';
import { FavoritesService } from './favorites.service';

describe('FavoritesService', () => {
  it('toggle ajoute puis retire un favori, count suit automatiquement', () => {
    const service = TestBed.inject(FavoritesService);
    expect(service.count()).toBe(0);
    expect(service.isFavorite(1)).toBe(false);

    service.toggle(1);
    service.toggle(2);
    expect(service.isFavorite(1)).toBe(true);
    expect(service.count()).toBe(2);

    service.toggle(1);
    expect(service.isFavorite(1)).toBe(false);
    expect(service.count()).toBe(1);
  });

  it('remove retire un favori sans erreur s’il n’existe pas', () => {
    const service = TestBed.inject(FavoritesService);
    service.toggle(3);
    service.remove(3);
    service.remove(99);
    expect(service.count()).toBe(0);
  });
});
