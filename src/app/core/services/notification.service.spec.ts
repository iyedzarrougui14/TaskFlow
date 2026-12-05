import { TestBed } from '@angular/core/testing';
import { NotificationService } from './notification.service';

describe('NotificationService', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('affiche un message puis le retire automatiquement', () => {
    const service = TestBed.inject(NotificationService);
    service.show('Bonjour', 'success', 1000);
    expect(service.notifications().map((n) => n.message)).toEqual(['Bonjour']);

    vi.advanceTimersByTime(1000);
    expect(service.notifications()).toEqual([]);
  });

  it('dismiss retire un message précis', () => {
    const service = TestBed.inject(NotificationService);
    service.show('A');
    service.show('B');
    service.dismiss(service.notifications()[0].id);
    expect(service.notifications().map((n) => n.message)).toEqual(['B']);
  });
});
