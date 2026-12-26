import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from './api';
import { Card, CardPayload } from './models';

@Injectable({ providedIn: 'root' })
export class CardService {
  private readonly http = inject(HttpClient);

  list(columnId: number): Observable<Card[]> {
    return this.http.get<Card[]>(`${API_URL}/columns/${columnId}/cards`);
  }

  create(columnId: number, payload: CardPayload): Observable<Card> {
    return this.http.post<Card>(`${API_URL}/columns/${columnId}/cards`, payload);
  }

  update(id: number, payload: CardPayload): Observable<Card> {
    return this.http.put<Card>(`${API_URL}/cards/${id}`, payload);
  }

  move(id: number, columnId: number, position: number): Observable<Card> {
    return this.http.patch<Card>(`${API_URL}/cards/${id}/move`, { columnId, position });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${API_URL}/cards/${id}`);
  }
}