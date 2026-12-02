import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, delay, of, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ExpertiseLineItem, ExpertiseReport } from '../models/expertise.model';
import { MockDatabaseService } from './mock-database.service';

@Injectable({ providedIn: 'root' })
export class ExpertiseApiService {
  private readonly http = inject(HttpClient);
  private readonly mockDb = inject(MockDatabaseService);

  getAssignedExpertises(): Observable<ExpertiseReport[]> {
    if (!environment.useMockApi) {
      return this.http.get<ExpertiseReport[]>(`${environment.apiBaseUrl}/expert/reports`);
    }
    return of([...this.mockDb.expertiseReports()]).pipe(delay(environment.mockLatencyMs));
  }

  getExpertiseByClaimId(claimId: string): Observable<ExpertiseReport | null> {
    if (!environment.useMockApi) {
      return this.http.get<ExpertiseReport | null>(`${environment.apiBaseUrl}/claims/${claimId}/expertise`);
    }
    const found = this.mockDb.expertiseReports().find((e) => e.claimId === claimId) ?? null;
    return of(found).pipe(delay(environment.mockLatencyMs));
  }

  saveAndValidateExpertise(
    reportId: string,
    payload: {
      vehicleConditionNote: string;
      technicalConclusion: string;
      lines: ExpertiseLineItem[];
      validate: boolean;
    }
  ): Observable<ExpertiseReport> {
    if (!environment.useMockApi) {
      return this.http.put<ExpertiseReport>(`${environment.apiBaseUrl}/expert/reports/${reportId}`, payload);
    }

    const totalParts = payload.lines
      .filter((l) => l.type === 'PART')
      .reduce((acc, l) => acc + l.total, 0);
    const totalLabor = payload.lines
      .filter((l) => l.type !== 'PART')
      .reduce((acc, l) => acc + l.total, 0);
    const totalAmount = totalParts + totalLabor;

    let updated: ExpertiseReport | undefined;
    const now = new Date().toISOString();

    this.mockDb.expertiseReports.update((items) =>
      items.map((rep) => {
        if (rep.id !== reportId) return rep;
        updated = {
          ...rep,
          vehicleConditionNote: payload.vehicleConditionNote,
          technicalConclusion: payload.technicalConclusion,
          lines: payload.lines,
          totalParts,
          totalLabor,
          totalAmount,
          status: payload.validate ? 'VALIDATED' : 'DRAFT',
          validatedAt: payload.validate ? now : rep.validatedAt,
          updatedAt: now,
        };
        return updated;
      })
    );

    if (!updated) {
      return throwError(() => ({ status: 404, error: { message: 'Rapport introuvable' } }));
    }

    if (payload.validate) {
      const validated = updated;
      this.mockDb.claims.update((claims) =>
        claims.map((c) =>
          c.id === validated.claimId
            ? {
                ...c,
                estimatedAmount: totalAmount,
                status: 'EXPERTISE_COMPLETED',
                updatedAt: now,
                timeline: [
                  ...c.timeline,
                  {
                    id: `tl-${Date.now()}`,
                    timestamp: now,
                    actorName: validated.expertName,
                    actorRole: 'Expert',
                    title: 'Rapport d\'expertise validé',
                    description: `Chiffrage final arrêté à ${totalAmount.toLocaleString('fr-FR')} € TTC.`,
                    tone: 'success',
                  },
                ],
              }
            : c
        )
      );
    }

    return of(updated).pipe(delay(environment.mockLatencyMs));
  }
}
