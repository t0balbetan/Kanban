import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { AuthService } from '../core/auth.service';
import { BoardService } from '../core/board.service';
import { Board } from '../core/models';

@Component({
  selector: 'app-boards',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <header class="top">
      <strong>Kanban</strong>
      <span>{{ auth.user()?.name }}</span>
      <button type="button" class="ghost" (click)="auth.logout()">Cerrar sesión</button>
    </header>

    <main class="page">
      <h1>Mis tableros</h1>

      <form class="new-board" [formGroup]="createForm" (ngSubmit)="create()">
        <input type="text" formControlName="name" placeholder="Nombre del nuevo tablero" />
        <button type="submit" [disabled]="createForm.invalid">Crear tablero</button>
      </form>

      @if (error()) {
        <p class="error">{{ error() }}</p>
      }

      @if (loading()) {
        <p class="info">Cargando...</p>
      } @else if (boards().length === 0) {
        <p class="info">Aún no tienes tableros. Crea el primero arriba.</p>
      } @else {
        <ul class="grid">
          @for (board of boards(); track board.id) {
            <li class="tile">
              @if (editingId() === board.id) {
                <form [formGroup]="editForm" (ngSubmit)="saveEdit(board)">
                  <input type="text" formControlName="name" />
                  <div class="actions">
                    <button type="submit" [disabled]="editForm.invalid">Guardar</button>
                    <button type="button" class="ghost" (click)="cancelEdit()">Cancelar</button>
                  </div>
                </form>
              } @else {
                <a class="name" [routerLink]="['/boards', board.id]">{{ board.name }}</a>
                <div class="actions">
                  <button type="button" class="ghost" (click)="startEdit(board)">Renombrar</button>
                  <button type="button" class="danger" (click)="remove(board)">Eliminar</button>
                </div>
              }
            </li>
          }
        </ul>
      }
    </main>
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
    .page {
      max-width: 900px;
      margin: 0 auto;
      padding: 1.5rem;
    }
    .new-board {
      display: flex;
      gap: 0.5rem;
      margin-bottom: 1rem;
    }
    .new-board input {
      flex: 1;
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
      padding: 0.55rem 0.9rem;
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
    .grid {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
      gap: 1rem;
    }
    .tile {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      padding: 1rem;
      background: var(--surface);
      border-radius: 12px;
      box-shadow: 0 1px 3px rgba(9, 30, 66, 0.15);
    }
    .tile form {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }
    .name {
      font-weight: 600;
      font-size: 1.05rem;
      color: var(--text);
      text-decoration: none;
      word-break: break-word;
    }
    .name:hover {
      color: var(--primary);
    }
    .actions {
      display: flex;
      gap: 0.25rem;
    }
    .error {
      color: var(--danger);
    }
    .info {
      color: var(--muted);
    }
  `,
})
export class Boards {
  protected readonly auth = inject(AuthService);
  private readonly boardService = inject(BoardService);
  private readonly fb = inject(FormBuilder);

  protected readonly boards = signal<Board[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly editingId = signal<number | null>(null);

  protected readonly createForm = this.fb.nonNullable.group({
    name: ['', [Validators.required]],
  });

  protected readonly editForm = this.fb.nonNullable.group({
    name: ['', [Validators.required]],
  });

  constructor() {
    this.load();
  }

  private load(): void {
    this.boardService.list().subscribe({
      next: (boards) => {
        this.boards.set(boards);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.error.set('No se pudieron cargar los tableros');
      },
    });
  }

  protected create(): void {
    const name = this.createForm.controls.name.value.trim();
    if (!name) {
      return;
    }

    this.error.set(null);
    this.boardService.create(name).subscribe({
      next: (board) => {
        this.boards.update((list) => [...list, board]);
        this.createForm.reset();
      },
      error: () => this.error.set('No se pudo crear el tablero'),
    });
  }

  protected startEdit(board: Board): void {
    this.editingId.set(board.id);
    this.editForm.setValue({ name: board.name });
  }

  protected cancelEdit(): void {
    this.editingId.set(null);
  }

  protected saveEdit(board: Board): void {
    const name = this.editForm.controls.name.value.trim();
    if (!name) {
      return;
    }

    this.error.set(null);
    this.boardService.update(board.id, name).subscribe({
      next: (updated) => {
        this.boards.update((list) => list.map((b) => (b.id === updated.id ? updated : b)));
        this.editingId.set(null);
      },
      error: () => this.error.set('No se pudo renombrar el tablero'),
    });
  }

  protected remove(board: Board): void {
    if (!confirm(`¿Eliminar el tablero "${board.name}" con todas sus columnas y tarjetas?`)) {
      return;
    }

    this.error.set(null);
    this.boardService.delete(board.id).subscribe({
      next: () => this.boards.update((list) => list.filter((b) => b.id !== board.id)),
      error: () => this.error.set('No se pudo eliminar el tablero'),
    });
  }
}