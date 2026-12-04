import { Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AddTask } from '../components/add-task/add-task';
import { StatsBar } from '../components/stats-bar/stats-bar';
import { TaskFilters } from '../components/task-filters/task-filters';
import { TaskList } from '../components/task-list/task-list';
import { AuthService } from '../core/auth.service';
import { TaskStore } from '../core/task-store';

@Component({
  selector: 'app-tasks-page',
  imports: [AddTask, StatsBar, TaskFilters, TaskList],
  template: `
    <header class="topbar">
      <div class="container topbar__inner">
        <span class="brand"><span class="brand__mark" aria-hidden="true">✓</span> TaskFlow</span>
        <div class="topbar__user">
          <span class="muted">Hi, {{ auth.user()?.name }}</span>
          <button class="btn btn--ghost btn--sm" (click)="logout()">Sign out</button>
        </div>
      </div>
    </header>

    <main class="container stack">
      <app-stats-bar [stats]="store.stats()" />
      <app-add-task />

      @if (store.error(); as error) {
        <div class="alert" role="alert">
          <span>{{ error }}</span>
          <button class="btn btn--ghost btn--sm" (click)="store.dismissError()">Dismiss</button>
        </div>
      }

      <section class="card">
        <div class="card__header">
          <h2>
            Tasks <span class="muted">({{ store.total() }})</span>
          </h2>
        </div>
        <app-task-filters />
        <app-task-list />
      </section>
    </main>
  `,
})
export class TasksPage implements OnInit {
  protected readonly auth = inject(AuthService);
  protected readonly store = inject(TaskStore);
  private readonly router = inject(Router);

  ngOnInit(): void {
    void this.store.load();
  }

  protected async logout() {
    await this.auth.logout();
    await this.router.navigate(['/login']);
  }
}
