import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  UrlTree,
  provideRouter,
} from '@angular/router';
import { authGuard, guestGuard } from './auth.guards';
import { AuthService } from './auth.service';

describe('auth guards', () => {
  const route = {} as ActivatedRouteSnapshot;
  const state = { url: '/?page=2' } as RouterStateSnapshot;

  function setup(signedIn: boolean) {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const auth = TestBed.inject(AuthService);
    // Seed the private signal through the public API used after login.
    (auth as unknown as { currentUser: { set(v: unknown): void } }).currentUser.set(
      signedIn ? { id: '1', email: 'a@b.c', name: 'A', createdAt: '' } : null,
    );
    return TestBed.inject(Router);
  }

  it('authGuard redirects signed-out users to /login with a returnUrl', () => {
    const router = setup(false);
    const result = TestBed.runInInjectionContext(() => authGuard(route, state)) as UrlTree;
    expect(router.serializeUrl(result)).toBe('/login?returnUrl=%2F%3Fpage%3D2');
  });

  it('authGuard lets signed-in users through', () => {
    setup(true);
    expect(TestBed.runInInjectionContext(() => authGuard(route, state))).toBe(true);
  });

  it('guestGuard sends signed-in users to the board', () => {
    const router = setup(true);
    const result = TestBed.runInInjectionContext(() => guestGuard(route, state)) as UrlTree;
    expect(router.serializeUrl(result)).toBe('/');
  });
});
