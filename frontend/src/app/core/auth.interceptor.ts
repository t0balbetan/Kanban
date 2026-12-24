import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';

import { API_URL } from './api';
import { AuthService } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.token();

  const isApiCall = req.url.startsWith(API_URL);
  const isPublic =
    req.url.startsWith(`${API_URL}/auth/login`) || req.url.startsWith(`${API_URL}/auth/register`);

  const request =
    token && isApiCall && !isPublic
      ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
      : req;

  return next(request).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && token && !isPublic) {
        auth.logout();
      }
      return throwError(() => error);
    }),
  );
};