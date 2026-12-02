import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { NotificationService } from '../services/notification.service';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const notifications = inject(NotificationService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401) {
        notifications.error('Session expirée (401)', 'Veuillez vous reconnecter pour continuer.');
        void router.navigate(['/erreur/401']);
      } else if (error.status === 403) {
        notifications.error('Accès refusé (403)', 'Vous ne disposez pas des droits nécessaires.');
        void router.navigate(['/erreur/403']);
      } else if (error.status >= 500) {
        notifications.error('Erreur serveur', 'Le service AutoClaim est momentanément indisponible.');
      }
      return throwError(() => error);
    })
  );
};
