import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { NewTask, Paginated, Task, TaskPatch, TaskQuery, TaskStats } from './models';

/** Thin, typed wrapper over the REST API. No state lives here. */
@Injectable({ providedIn: 'root' })
export class TaskApi {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/tasks';

  list(query: TaskQuery): Observable<Paginated<Task>> {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== '' && value !== undefined && value !== null)
        params = params.set(key, String(value));
    }
    return this.http.get<Paginated<Task>>(this.base, { params });
  }

  stats(): Observable<TaskStats> {
    return this.http.get<TaskStats>(`${this.base}/stats`);
  }

  create(task: NewTask): Observable<Task> {
    return this.http.post<Task>(this.base, task);
  }

  update(id: string, patch: TaskPatch): Observable<Task> {
    return this.http.patch<Task>(`${this.base}/${id}`, patch);
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
