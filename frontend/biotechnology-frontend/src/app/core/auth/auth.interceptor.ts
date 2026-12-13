import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, from, switchMap, throwError } from 'rxjs';

import { AuthService } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);

  const isAuthEndpoint =
    request.url.includes('/auth/login') ||
    request.url.includes('/auth/refresh') ||
    request.url.includes('/auth/logout');

  const token = auth.getAccessToken();
  const outgoing =
    token && !isAuthEndpoint
      ? request.clone({
          setHeaders: { Authorization: `Bearer ${token}` },
          withCredentials: true,
        })
      : request;

  return next(outgoing).pipe(
    catchError((error: unknown) => {
      if (
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        !isAuthEndpoint
      ) {
        return from(auth.restoreSession()).pipe(
          switchMap((restored) => {
            const freshToken = auth.getAccessToken();
            if (!restored || !freshToken) {
              return throwError(() => error);
            }

            return next(
              request.clone({
                setHeaders: { Authorization: `Bearer ${freshToken}` },
                withCredentials: true,
              }),
            );
          }),
        );
      }

      return throwError(() => error);
    }),
  );
};
