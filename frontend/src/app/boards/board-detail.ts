import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin, map, of, switchMap } from 'rxjs';

import { AuthService } from '../core/auth.service';
import { BoardService } from '../core/board.service';
import { CardService } from '../core/card.service';
import { ColumnService } from '../core/column.service';
import { Board, Card, KanbanColumn } from '../core/models';

@Component({
  selector: 'app-board-detail',
  imports: [ReactiveFormsModule, RouterLink, DatePipe],
  template: `
    <header class="top">
      <a routerLink="/boards" class="back">← Mis tableros</a>
      <strong>{{ board()?.name }}</strong>
      <span>{{ auth.user()?.name }}</span>
      <button type="button" class="ghost" (click)="auth.logout()">Cerrar sesión</button>
    </header>

    @if (loading()) {
      <p class="info">Cargando tablero...</p>
    } @else if (error()) {
      <main class="page">
        <p class="error">{{ error() }}</p>
        <a routerLink="/boards">Volver a mis tableros</a>
      </main>
    } @else {
      @if (actionError()) {
        <p class="error banner">{{ actionError() }}</p>
      }

      <main class="board">
        @for (column of columns(); track column.id) {
          <section class="column">
            <h2>{{ column.name }} <small>{{ column.cards.length }}</small></h2>

            <ul class="cards">
              @for (card of column.cards; track card.id) {
                <li class="card">
                  <p class="title">{{ card.title }}</p>
                  @if (card.description) {
                    <p class="desc">{{ card.description }}</p>
                  }
                  @if (card.dueDate) {
                    <p class="due">📅 {{ card.dueDate | date: 'dd/MM/yyyy' }}</p>
                  }
                </li>
              }
            </ul>

            @if (addingCardTo() === column.id) {
              <form [formGroup]="cardForm" (ngSubmit)="addCard(column)">
                <input
                  type="text"
                  formControlName="title"
                  placeholder="Título de la tarjeta"
                  autofocus
                />
                <div class="actions">
                  <button type="submit" [disabled]="cardForm.invalid">Agregar</button>
                  <button type="button" class="ghost" (click)="cancelAddCard()">Cerrar</button>
                </div>
              </form>
            } @else {
              <button type="button" class="ghost add" (click)="startAddCard(column.id)">
                + Agregar tarjeta
              </button>
            }
          </section>
        }

        <section class="column new-column">
          <form [formGroup]="columnForm" (ngSubmit)="addColumn()">
            <input type="text" formControlName="name" placeholder="Nueva columna" />
            <button type="submit" [disabled]="columnForm.invalid">Agregar columna</button>
          </form>
        </section>
      </main>
    }
  `,
  styles: `
    .top {
      display: flex;
      align-items: center;
      gap: 1rem;
      padding: 0.75rem 1.5rem;
      background: var(--surface);
      box-shadow: 0 1px 3px rgba(9, 30, 66, 0.15);
    }
    .top span {
      margin-left: auto;
      color: var(--muted);
    }
    .back {
      color: var(--primary);
      text-decoration: none;
    }
    .page {
      padding: 1.5rem;
    }
    .info {
      padding: 1.5rem;
      color: var(--muted);
    }
    .error {
      color: var(--danger);
    }
    .banner {
      margin: 0;
      padding: 0.5rem 1.5rem;
      background: rgba(201, 55, 44, 0.1);
    }
    .board {
      display: flex;
      align-items: flex-start;
      gap: 1rem;
      padding: 1.5rem;
      overflow-x: auto;
    }
    .column {
      flex: 0 0 280px;
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      padding: 0.75rem;
      background: #ebecf0;
      border-radius: 12px;
    }
    .column h2 {
      margin: 0;
      font-size: 1rem;
    }
    .column h2 small {
      margin-left: 0.25rem;
      color: var(--muted);
      font-weight: 400;
    }
    .cards {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }
    .card {
      padding: 0.6rem 0.75rem;
      background: var(--surface);
      border-radius: 8px;
      box-shadow: 0 1px 2px rgba(9, 30, 66, 0.25);
    }
    .card p {
      margin: 0;
    }
    .card .title {
      font-weight: 600;
    }
    .card .desc {
      margin-top: 0.25rem;
      font-size: 0.85rem;
      color: var(--muted);
    }
    .card .due {
      margin-top: 0.4rem;
      font-size: 0.8rem;
      color: var(--muted);
    }
    form {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }
    input {
      padding: 0.55rem 0.75rem;
      border: 1px solid #c1c7d0;
      border-radius: 8px;
      font: inherit;
      color: var(--text);
      width: 100%;
    }
    input:focus {
      outline: 2px solid var(--primary);
      border-color: transparent;
    }
    button {
      padding: 0.5rem 0.9rem;
      border: 0;
      border-radius: 8px;
      background: var(--primary);
      color: #fff;
      font-weight: 600;
    }
    button:disabled {
      opacity: 0.6;
      cursor: default;
    }
    button.ghost {
      background: transparent;
      color: var(--text);
    }
    button.ghost:hover {
      background: rgba(9, 30, 66, 0.08);
    }
    .add {
      text-align: left;
      color: var(--muted);
    }
    .actions {
      display: flex;
      gap: 0.25rem;
    }
    .new-column {
      background: rgba(255, 255, 255, 0.6);
    }
  `,
})
export class BoardDetail {
  protected readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly boardService = inject(BoardService);
  private readonly columnService = inject(ColumnService);
  private readonly cardService = inject(CardService);
  private readonly fb = inject(FormBuilder);

  private readonly boardId = Number(this.route.snapshot.paramMap.get('id'));

  protected readonly board = signal<Board | null>(null);
  protected readonly columns = signal<KanbanColumn[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly actionError = signal<string | null>(null);
  protected readonly addingCardTo = signal<number | null>(null);

  protected readonly columnForm = this.fb.nonNullable.group({
    name: ['', [Validators.required]],
  });

  protected readonly cardForm = this.fb.nonNullable.group({
    title: ['', [Validators.required]],
  });

  constructor() {
    this.load();
  }

  private load(): void {
    forkJoin({
      board: this.boardService.get(this.boardId),
      columns: this.columnService.list(this.boardId),
    })
      .pipe(
        switchMap(({ board, columns }) =>
          (columns.length === 0
            ? of([] as Card[][])
            : forkJoin(columns.map((column) => this.cardService.list(column.id)))
          ).pipe(
            map((cardLists) => ({
              board,
              columns: columns.map((column, i) => ({ ...column, cards: cardLists[i] })),
            })),
          ),
        ),
      )
      .subscribe({
        next: ({ board, columns }) => {
          this.board.set(board);
          this.columns.set(columns);
          this.loading.set(false);
        },
        error: (err: HttpErrorResponse) => {
          this.loading.set(false);
          this.error.set(
            err.status === 404 || err.status === 400
              ? 'Tablero no encontrado'
              : 'No se pudo cargar el tablero',
          );
        },
      });
  }

  protected addColumn(): void {
    const name = this.columnForm.controls.name.value.trim();
    if (!name) {
      return;
    }

    this.actionError.set(null);
    this.columnService.create(this.boardId, name).subscribe({
      next: (column) => {
        this.columns.update((list) => [...list, { ...column, cards: [] }]);
        this.columnForm.reset();
      },
      error: () => this.actionError.set('No se pudo crear la columna'),
    });
  }

  protected startAddCard(columnId: number): void {
    this.cardForm.reset();
    this.addingCardTo.set(columnId);
  }

  protected cancelAddCard(): void {
    this.addingCardTo.set(null);
  }

  protected addCard(column: KanbanColumn): void {
    const title = this.cardForm.controls.title.value.trim();
    if (!title) {
      return;
    }

    this.actionError.set(null);
    this.cardService.create(column.id, { title, description: null, dueDate: null }).subscribe({
      next: (card) => {
        this.columns.update((list) =>
          list.map((c) => (c.id === column.id ? { ...c, cards: [...c.cards, card] } : c)),
        );
        this.cardForm.reset();
      },
      error: () => this.actionError.set('No se pudo crear la tarjeta'),
    });
  }
}