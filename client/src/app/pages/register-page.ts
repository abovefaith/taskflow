import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { apiErrorMessage } from '../core/api-error';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-register-page',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <main class="auth">
      <form class="card auth__card" [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <span class="brand"><span class="brand__mark" aria-hidden="true">✓</span> TaskFlow</span>
        <h1>Create your account</h1>
        <label class="field">
          <span>Name</span>
          <input class="input" formControlName="name" autocomplete="name" />
        </label>
        <label class="field">
          <span>Email</span>
          <input class="input" type="email" formControlName="email" autocomplete="email" />
        </label>
        <label class="field">
          <span>Password</span>
          <input
            class="input"
            type="password"
            formControlName="password"
            autocomplete="new-password"
          />
          <small class="muted">At least 8 characters.</small>
        </label>
        @if (error()) {
          <p class="form-error" role="alert">{{ error() }}</p>
        }
        <button class="btn btn--primary btn--block" type="submit" [disabled]="loading()">
          {{ loading() ? 'Creating account…' : 'Create account' }}
        </button>
        <p class="muted center">Already have an account? <a routerLink="/login">Sign in</a></p>
      </form>
    </main>
  `,
})
export class RegisterPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
  });

  async submit(): Promise<void> {
    if (this.form.invalid) {
      const c = this.form.controls;
      this.error.set(
        c.name.invalid
          ? 'Enter your name.'
          : c.email.invalid
            ? 'Enter a valid email address.'
            : 'Password must be 8–72 characters.',
      );
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    try {
      const { name, email, password } = this.form.getRawValue();
      await this.auth.register(name.trim(), email, password);
      await this.router.navigateByUrl('/');
    } catch (err) {
      this.error.set(apiErrorMessage(err, 'Could not create your account.'));
    } finally {
      this.loading.set(false);
    }
  }
}
