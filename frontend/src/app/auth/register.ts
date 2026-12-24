import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';

import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <main class="auth">
      <form class="auth-card" [formGroup]="form" (ngSubmit)="submit()">
        <h1>Crear cuenta</h1>

        <label>
          Nombre
          <input type="text" formControlName="name" autocomplete="name" />
        </label>
        @if (form.controls.name.touched && form.controls.name.invalid) {
          <p class="field-error">Ingresa tu nombre</p>
        }

        <label>
          Email
          <input type="email" formControlName="email" autocomplete="email" />
        </label>
        @if (form.controls.email.touched && form.controls.email.invalid) {
          <p class="field-error">Ingresa un email válido</p>
        }

        <label>
          Contraseña
          <input type="password" formControlName="password" autocomplete="new-password" />
        </label>
        @if (form.controls.password.touched && form.controls.password.invalid) {
          <p class="field-error">La contraseña debe tener al menos 8 caracteres</p>
        }

        @if (error()) {
          <p class="error">{{ error() }}</p>
        }

        <button type="submit" [disabled]="loading()">
          {{ loading() ? 'Creando cuenta...' : 'Registrarme' }}
        </button>

        <p class="alt">¿Ya tienes cuenta? <a routerLink="/login">Inicia sesión</a></p>
      </form>
    </main>
  `,
})
export class Register {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.error.set(null);

    const { name, email, password } = this.form.getRawValue();

    this.auth
      .register({ name, email, password })
      .pipe(switchMap(() => this.auth.login({ email, password })))
      .subscribe({
        next: () => this.router.navigate(['/boards']),
        error: (err: HttpErrorResponse) => {
          this.loading.set(false);
          this.error.set(
            err.status === 409
              ? 'Ese email ya está registrado'
              : err.status === 400
                ? 'Revisa los datos ingresados'
                : 'No se pudo conectar con el servidor',
          );
        },
      });
  }
}