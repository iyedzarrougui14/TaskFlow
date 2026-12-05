import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { flushApi, provideMockApi } from '../../testing/mock-api';
import { API_URL } from '../api.config';
import { UserService } from './user.service';

describe('UserService', () => {
  let http: HttpTestingController;

  function setup() {
    TestBed.configureTestingModule({ providers: provideMockApi() });
    http = TestBed.inject(HttpTestingController);
    return TestBed.inject(UserService);
  }

  it('charge les utilisateurs avec GET /users', () => {
    const service = setup();
    expect(service.loading()).toBe(true);

    flushApi(http);

    expect(service.loading()).toBe(false);
    expect(service.users().length).toBe(4);
    expect(service.users()[0].id).toBe(1);
  });

  it('renseigne error si la requête échoue', () => {
    const service = setup();
    http.expectOne(`${API_URL}/users`).error(new ProgressEvent('error'));

    expect(service.error()).toContain('npm run api');
    expect(service.loading()).toBe(false);
  });

  it('getUserById appelle GET /users/:id', () => {
    const service = setup();
    flushApi(http);
    let result: unknown;

    service.getUserById(2).subscribe((user) => (result = user));
    http.expectOne(`${API_URL}/users/2`).flush({ id: '2', name: 'Youssef Trabelsi' });

    expect(result).toEqual({ id: 2, name: 'Youssef Trabelsi' });
  });

  it('getUserById renvoie undefined si l’utilisateur n’existe pas (404)', () => {
    const service = setup();
    flushApi(http);
    let result: unknown = 'pending';

    service.getUserById(99).subscribe((user) => (result = user));
    http.expectOne(`${API_URL}/users/99`).flush({}, { status: 404, statusText: 'Not Found' });

    expect(result).toBeUndefined();
  });
});
