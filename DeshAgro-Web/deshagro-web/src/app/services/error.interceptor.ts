import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { tap } from 'rxjs';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const snack = inject(MatSnackBar);
  return next(req).pipe(tap({
    error: (e: HttpErrorResponse) => {
      const fields = Object.values(e.error?.errors ?? {}).flat().join(' ');
      const message = typeof e.error === 'string' && e.status < 500 ? e.error : fields;
      snack.open(message || 'Request failed. Check that the API is running.', 'Close', { duration: 6000 });
    },
  }));
};
