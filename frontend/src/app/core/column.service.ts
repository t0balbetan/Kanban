import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from './api';
import { Column } from './models';

@Injectable({ providedIn: 'root' })
export class ColumnService {
  private readonly http = inject(HttpClient);

  list(boardId: number): Observable<Column[]> {
    return this.http.get<Column[]>(`${API_URL}/boards/${boardId}/columns`);
  }

  create(boardId: number, name: string): Observable<Column> {
    return this.http.post<Column>(`${API_URL}/boards/${boardId}/columns`, { name });
  }

  update(id: number, name: string): Observable<Column> {
    return this.http.put<Column>(`${API_URL}/columns/${id}`, { name });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${API_URL}/columns/${id}`);
  }
}