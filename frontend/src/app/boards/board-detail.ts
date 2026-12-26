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
import { Board, Card, CardPayload, KanbanColumn } from '../core/models';
import { CdkDrag, CdkDragDrop, CdkDropList, CdkDropListGroup } from '@angular/cdk/drag-drop';

@Component({
  selector: 'app-board-detail',
  imports: [ReactiveFormsModule, RouterLink, DatePipe, CdkDropListGroup, CdkDropList, CdkDrag],
  host: { '(document:keydown.escape)': 'closeCard()' },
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

      <main class="board" cdkDropListGroup>
        @for (column of columns(); track column.id) {
          <section class="column">
            @if (editingColumnId() === column.id) {
              <form [formGroup]="columnEditForm" (ngSubmit)="saveColumn(column)">
                <input type="text" formControlName="name" />
                <div class="actions">
                  <button type="submit" [disabled]="columnEditForm.invalid">Guardar</button>
                  <button type="button" class="ghost" (click)="cancelEditColumn()">Cancelar</button>
                </div>
              </form>
            } @else {
              <div class="col-head">
                <h2>
                  {{ column.name }} <small>{{ column.cards.length }}</small>
                </h2>
                <div class="col-actions">
                  <button
                    type="button"
                    class="icon"
                    title="Renombrar columna"
                    aria-label="Renombrar columna"
                    (click)="startEditColumn(column)"
                  >
                    ✎
                  </button>
                  <button
                    type="button"
                    class="icon danger"
                    title="Eliminar columna"
                    aria-label="Eliminar columna"
                    (click)="removeColumn(column)"
                  >
                    ✕
                  </button>
                </div>
              </div>
            }

            <ul
              class="cards"
              cdkDropList
              [cdkDropListData]="column.id"
              (cdkDropListDropped)="drop($event)"
            >
              @for (card of column.cards; track card.id) {
                <li
                  class="card"
                  cdkDrag
                  [cdkDragData]="card"
                  (cdkDragStarted)="onDragStarted()"
                  (cdkDragEnded)="onDragEnded()"
                  tabindex="0"
                  role="button"
                  (click)="openCard(card)"
                  (keydown.enter)="openCard(card)"
                >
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
                <input type="text" formControlName="title" placeholder="Título de la tarjeta" />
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

    @if (selectedCard()) {
      <div class="backdrop" (click)="closeCard()">
        <form
          class="dialog"
          [formGroup]="cardEditForm"
          (ngSubmit)="saveCard()"
          (click)="$event.stopPropagation()"
        >
          <h2>Editar tarjeta</h2>

          <label>
            Título
            <input type="text" formControlName="title" />
          </label>

          <label>
            Descripción
            <textarea formControlName="description" rows="4"></textarea>
          </label>

          <label>
            Fecha límite
            <input type="date" formControlName="dueDate" />
          </label>

          @if (dialogError()) {
            <p class="error">{{ dialogError() }}</p>
          }

          <div class="dialog-actions">
            <button type="button" class="danger" (click)="removeCard()">Eliminar</button>
            <span class="spacer"></span>
            <button type="button" class="ghost" (click)="closeCard()">Cancelar</button>
            <button type="submit" [disabled]="cardEditForm.invalid">Guardar</button>
          </div>
        </form>
      </div>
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
    .col-head {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    .col-head h2 {
      margin: 0;
      font-size: 1rem;
      flex: 1;
      word-break: break-word;
    }
    .col-head h2 small {
      margin-left: 0.25rem;
      color: var(--muted);
      font-weight: 400;
    }
    .col-actions {
      display: flex;
      gap: 0.1rem;
    }
    .cards {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      min-height: 2.5rem;
    }
    .cards.cdk-drop-list-dragging .card:not(.cdk-drag-placeholder) {
      transition: transform 200ms cubic-bezier(0, 0, 0.2, 1);
    }
    .card {
      padding: 0.6rem 0.75rem;
      background: var(--surface);
      border-radius: 8px;
      box-shadow: 0 1px 2px rgba(9, 30, 66, 0.25);
      cursor: grab;
    }
    .card:hover,
    .card:focus-visible {
      outline: 2px solid var(--primary);
    }
    .card p {
      margin: 0;
    }
    .card .title {
      font-weight: 600;
      word-break: break-word;
    }
    .card .desc {
      margin-top: 0.25rem;
      font-size: 0.85rem;
      color: var(--muted);
      white-space: pre-line;
      word-break: break-word;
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
    input,
    textarea {
      padding: 0.55rem 0.75rem;
      border: 1px solid #c1c7d0;
      border-radius: 8px;
      font: inherit;
      color: var(--text);
      width: 100%;
    }
    textarea {
      resize: vertical;
    }
    input:focus,
    textarea:focus {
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
    button.danger {
      background: transparent;
      color: var(--danger);
    }
    button.danger:hover {
      background: rgba(201, 55, 44, 0.1);
    }
    button.icon {
      padding: 0.25rem 0.5rem;
      background: transparent;
      color: var(--muted);
      font-weight: 400;
    }
    button.icon:hover {
      background: rgba(9, 30, 66, 0.08);
      color: var(--text);
    }
    button.icon.danger:hover {
      color: var(--danger);
      background: rgba(201, 55, 44, 0.1);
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
    .backdrop {
      position: fixed;
      inset: 0;
      display: grid;
      place-items: center;
      padding: 1rem;
      background: rgba(9, 30, 66, 0.54);
    }
    .dialog {
      width: 100%;
      max-width: 460px;
      gap: 0.9rem;
      padding: 1.5rem;
      background: var(--surface);
      border-radius: 12px;
      box-shadow: 0 8px 30px rgba(9, 30, 66, 0.35);
    }
    .dialog h2 {
      margin: 0;
      font-size: 1.2rem;
    }
    .dialog label {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
      font-size: 0.9rem;
      color: var(--muted);
    }
    .dialog-actions {
      display: flex;
      align-items: center;
      gap: 0.25rem;
    }
    .spacer {
      flex: 1;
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
  protected readonly editingColumnId = signal<number | null>(null);
  protected readonly selectedCard = signal<Card | null>(null);
  protected readonly dialogError = signal<string | null>(null);
  private suppressClick = false;

  protected readonly columnForm = this.fb.nonNullable.group({
    name: ['', [Validators.required]],
  });

  protected readonly columnEditForm = this.fb.nonNullable.group({
    name: ['', [Validators.required]],
  });

  protected readonly cardForm = this.fb.nonNullable.group({
    title: ['', [Validators.required]],
  });

  protected readonly cardEditForm = this.fb.nonNullable.group({
    title: ['', [Validators.required]],
    description: [''],
    dueDate: [''],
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

  // ---------- Columnas ----------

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

  protected startEditColumn(column: KanbanColumn): void {
    this.columnEditForm.setValue({ name: column.name });
    this.editingColumnId.set(column.id);
  }

  protected cancelEditColumn(): void {
    this.editingColumnId.set(null);
  }

  protected saveColumn(column: KanbanColumn): void {
    const name = this.columnEditForm.controls.name.value.trim();
    if (!name) {
      return;
    }

    this.actionError.set(null);
    this.columnService.update(column.id, name).subscribe({
      next: (updated) => {
        this.columns.update((list) =>
          list.map((c) => (c.id === updated.id ? { ...c, name: updated.name } : c)),
        );
        this.editingColumnId.set(null);
      },
      error: () => this.actionError.set('No se pudo renombrar la columna'),
    });
  }

  protected removeColumn(column: KanbanColumn): void {
    const count = column.cards.length;
    const detail =
      count === 0
        ? ''
        : ` Se eliminarán también sus ${count} ${count === 1 ? 'tarjeta' : 'tarjetas'}.`;

    if (!confirm(`¿Eliminar la columna "${column.name}"?${detail}`)) {
      return;
    }

    this.actionError.set(null);
    this.columnService.delete(column.id).subscribe({
      next: () =>
        this.columns.update((list) =>
          list.filter((c) => c.id !== column.id).map((c, i) => ({ ...c, position: i })),
        ),
      error: () => this.actionError.set('No se pudo eliminar la columna'),
    });
  }

  // ---------- Tarjetas ----------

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

  protected openCard(card: Card): void {
    if (this.suppressClick) {
    return;
  }
    this.cardEditForm.setValue({
      title: card.title,
      description: card.description ?? '',
      dueDate: card.dueDate ?? '',
    });
    this.dialogError.set(null);
    this.selectedCard.set(card);
  }

  protected closeCard(): void {
    this.selectedCard.set(null);
  }

  protected saveCard(): void {
    const card = this.selectedCard();
    if (!card) {
      return;
    }

    const { title, description, dueDate } = this.cardEditForm.getRawValue();
    if (!title.trim()) {
      this.dialogError.set('El título no puede estar vacío');
      return;
    }

    const payload: CardPayload = {
      title: title.trim(),
      description: description.trim() || null,
      dueDate: dueDate || null,
    };

    this.dialogError.set(null);
    this.cardService.update(card.id, payload).subscribe({
      next: (updated) => {
        this.columns.update((list) =>
          list.map((c) => ({
            ...c,
            cards: c.cards.map((k) => (k.id === updated.id ? updated : k)),
          })),
        );
        this.closeCard();
      },
      error: () => this.dialogError.set('No se pudo guardar la tarjeta'),
    });
  }

  protected removeCard(): void {
    const card = this.selectedCard();
    if (!card || !confirm(`¿Eliminar la tarjeta "${card.title}"?`)) {
      return;
    }

    this.dialogError.set(null);
    this.cardService.delete(card.id).subscribe({
      next: () => {
        this.columns.update((list) =>
          list.map((c) => ({
            ...c,
            cards: c.cards.filter((k) => k.id !== card.id).map((k, i) => ({ ...k, position: i })),
          })),
        );
        this.closeCard();
      },
      error: () => this.dialogError.set('No se pudo eliminar la tarjeta'),
    });
  }

   // ---------- Arrastrar y soltar ----------
  protected onDragStarted(): void {
    this.suppressClick = true;
  }

  protected onDragEnded(): void {
    setTimeout(() => (this.suppressClick = false));
  }

  protected drop(event: CdkDragDrop<number>): void {
    const sourceId = event.previousContainer.data;
    const targetId = event.container.data;
    const card: Card = event.item.data;

    if (sourceId === targetId && event.previousIndex === event.currentIndex) {
      return;
    }

    const previous = this.columns();
    const next = previous.map((c) => ({ ...c, cards: [...c.cards] }));
    const source = next.find((c) => c.id === sourceId);
    const target = next.find((c) => c.id === targetId);
    if (!source || !target) {
      return;
    }

    const [moved] = source.cards.splice(event.previousIndex, 1);
    target.cards.splice(event.currentIndex, 0, { ...moved, columnId: targetId });

    for (const column of [source, target]) {
      column.cards = column.cards.map((k, i) => ({ ...k, position: i }));
    }

    this.columns.set(next);
    this.actionError.set(null);

    this.cardService.move(card.id, targetId, event.currentIndex).subscribe({
      error: () => {
        this.columns.set(previous);
        this.actionError.set('No se pudo mover la tarjeta. Se restauró su posición anterior.');
        this.resync();
      },
    });
  }

  private resync(): void {
    this.columnService
      .list(this.boardId)
      .pipe(
        switchMap((columns) =>
          columns.length === 0
            ? of([] as KanbanColumn[])
            : forkJoin(
                columns.map((column) =>
                  this.cardService.list(column.id).pipe(map((cards) => ({ ...column, cards }))),
                ),
              ),
        ),
      )
      .subscribe({ next: (columns) => this.columns.set(columns) });
  }
}
