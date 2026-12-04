import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';

const user = { id: 'u1', email: 'ada@example.com', name: 'Ada', createdAt: '2026-01-01T00:00:00Z' };

describe('AuthService', () => {
  let auth: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('restores an existing session', async () => {
    const restoring = auth.restoreSession();
    http.expectOne('/api/auth/me').flush({ user });
    await restoring;
    expect(auth.user()).toEqual(user);
    expect(auth.isAuthenticated()).toBe(true);
  });

  it('treats an anonymous session as signed out', async () => {
    const restoring = auth.restoreSession();
    http.expectOne('/api/auth/me').flush({ user: null });
    await restoring;
    expect(auth.isAuthenticated()).toBe(false);
  });

  it('treats a network failure on startup as signed out without throwing', async () => {
    const restoring = auth.restoreSession();
    http.expectOne('/api/auth/me').flush(null, { status: 0, statusText: 'Unknown Error' });
    await expect(restoring).resolves.toBeUndefined();
    expect(auth.isAuthenticated()).toBe(false);
  });

  it('logs in and out', async () => {
    const login = auth.login('ada@example.com', 'secret123');
    const req = http.expectOne('/api/auth/login');
    expect(req.request.body).toEqual({ email: 'ada@example.com', password: 'secret123' });
    req.flush({ user });
    await login;
    expect(auth.user()?.name).toBe('Ada');

    const logout = auth.logout();
    http.expectOne('/api/auth/logout').flush(null, { status: 204, statusText: 'No Content' });
    await logout;
    expect(auth.isAuthenticated()).toBe(false);
  });

  it('propagates login failures to the caller', async () => {
    const login = auth.login('ada@example.com', 'wrong');
    http
      .expectOne('/api/auth/login')
      .flush(
        { error: { message: 'Invalid email or password' } },
        { status: 401, statusText: 'Unauthorized' },
      );
    await expect(login).rejects.toBeTruthy();
    expect(auth.isAuthenticated()).toBe(false);
  });
});
