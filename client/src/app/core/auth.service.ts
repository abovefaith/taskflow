import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { User } from './models';

/**
 * Session state. The session itself lives in an httpOnly cookie the browser manages,
 * so no token is ever stored in JavaScript-accessible storage.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly currentUser = signal<User | null>(null);

  readonly user = this.currentUser.asReadonly();
  readonly isAuthenticated = computed(() => this.currentUser() !== null);

  /** Restores the session on app start. Never throws. */
  async restoreSession(): Promise<void> {
    try {
      const { user } = await firstValueFrom(this.http.get<{ user: User | null }>('/api/auth/me'));
      this.currentUser.set(user);
    } catch {
      this.currentUser.set(null);
    }
  }

  async login(email: string, password: string): Promise<void> {
    const { user } = await firstValueFrom(
      this.http.post<{ user: User }>('/api/auth/login', { email, password }),
    );
    this.currentUser.set(user);
  }

  async register(name: string, email: string, password: string): Promise<void> {
    const { user } = await firstValueFrom(
      this.http.post<{ user: User }>('/api/auth/register', { name, email, password }),
    );
    this.currentUser.set(user);
  }

  async logout(): Promise<void> {
    try {
      await firstValueFrom(this.http.post('/api/auth/logout', {}));
    } finally {
      this.clearSession();
    }
  }

  clearSession(): void {
    this.currentUser.set(null);
  }
}
