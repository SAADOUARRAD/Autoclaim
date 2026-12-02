import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, delay, of, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../auth/auth.service';
import { FraudAlert, FraudDecisionStatus } from '../models/fraud.model';
import { MockDatabaseService } from './mock-database.service';

@Injectable({ providedIn: 'root' })
export class FraudApiService {
  private readonly http = inject(HttpClient);
  private readonly mockDb = inject(MockDatabaseService);
  private readonly auth = inject(AuthService);

  getAlerts(): Observable<FraudAlert[]> {
    if (!environment.useMockApi) {
      return this.http.get<FraudAlert[]>(`${environment.apiBaseUrl}/fraud/alerts`);
    }
    return of([...this.mockDb.fraudAlerts()]).pipe(delay(environment.mockLatencyMs));
  }

  getAlertsByClaimId(claimId: string): Observable<FraudAlert[]> {
    if (!environment.useMockApi) {
      return this.http.get<FraudAlert[]>(`${environment.apiBaseUrl}/claims/${claimId}/fraud-alerts`);
    }
    return of(this.mockDb.fraudAlerts().filter((a) => a.claimId === claimId)).pipe(
      delay(environment.mockLatencyMs)
    );
  }

  submitManagerDecision(
    alertId: string,
    status: Exclude<FraudDecisionStatus, 'PENDING'>,
    note: string
  ): Observable<FraudAlert> {
    if (!environment.useMockApi) {
      return this.http.post<FraudAlert>(`${environment.apiBaseUrl}/fraud/alerts/${alertId}/decision`, {
        status,
        note,
      });
    }

    const user = this.auth.currentUser();
    const actorName = user ? `${user.firstName} ${user.lastName}` : 'Sophie Martin';
    const now = new Date().toISOString();
    let updated: FraudAlert | undefined;

    this.mockDb.fraudAlerts.update((alerts) =>
      alerts.map((alert) => {
        if (alert.id !== alertId) return alert;
        updated = {
          ...alert,
          status,
          managerDecisionNote: note,
          reviewedBy: actorName,
          reviewedAt: now,
          history: [
            ...alert.history,
            {
              timestamp: now,
              actor: actorName,
              action:
                status === 'CLEARED'
                  ? 'Alerte levée par le gestionnaire'
                  : status === 'CONFIRMED_SUSPICION'
                  ? 'Suspicion confirmée (décision humaine)'
                  : 'Escalade pour enquête complémentaire',
              note,
            },
          ],
        };
        return updated;
      })
    );

    if (!updated) {
      return throwError(() => ({ status: 404, error: { message: 'Alerte introuvable' } }));
    }
    return of(updated).pipe(delay(environment.mockLatencyMs));
  }
}
