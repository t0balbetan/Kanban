import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from './api';
import { Board } from './models';

@Injectable({ providedIn: 'root' })
export class BoardService {
  private readonly http = inject(HttpClient);

  list(): Observable<Board[]> {
    return this.http.get<Board[]>(`${API_URL}/boards`);
  }

  get(id: number): Observable<Board> {
    return this.http.get<Board>(`${API_URL}/boards/${id}`);
  }

  create(name: string): Observable<Board> {
    return this.http.post<Board>(`${API_URL}/boards`, { name });
  }

  update(id: number, name: string): Observable<Board> {
    return this.http.put<Board>(`${API_URL}/boards/${id}`, { name });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${API_URL}/boards/${id}`);
  }
}