import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, delay, of, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AccidentReport, ImpactZone } from '../models/accident-report.model';
import { MockDatabaseService } from './mock-database.service';

@Injectable({ providedIn: 'root' })
export class AccidentReportApiService {
  private readonly http = inject(HttpClient);
  private readonly mockDb = inject(MockDatabaseService);

  getReports(): Observable<AccidentReport[]> {
    if (!environment.useMockApi) {
      return this.http.get<AccidentReport[]>(`${environment.apiBaseUrl}/accident-reports`);
    }
    return of([...this.mockDb.accidentReports()]).pipe(delay(environment.mockLatencyMs));
  }

  getReportById(id: string): Observable<AccidentReport> {
    if (!environment.useMockApi) {
      return this.http.get<AccidentReport>(`${environment.apiBaseUrl}/accident-reports/${id}`);
    }
    const found = this.mockDb.accidentReports().find((r) => r.id === id);
    if (!found) {
      return throwError(() => ({ status: 404, error: { message: 'Constat introuvable' } }));
    }
    return of(found).pipe(delay(environment.mockLatencyMs));
  }

  getPublicReportByToken(token: string, verificationCode: string): Observable<AccidentReport> {
    if (!environment.useMockApi) {
      return this.http.post<AccidentReport>(`${environment.apiBaseUrl}/public/accident-reports/verify`, {
        token,
        verificationCode,
      });
    }
    const found = this.mockDb.accidentReports().find((r) => r.partyBInvitationToken === token);
    if (!found) {
      return throwError(() => ({ status: 404, error: { message: 'Lien d\'invitation invalide ou expiré.' } }));
    }
    if (found.partyBVerificationCode !== verificationCode.trim()) {
      return throwError(() => ({ status: 403, error: { message: 'Code de vérification incorrect.' } }));
    }
    return of({ ...found }).pipe(delay(environment.mockLatencyMs));
  }

  createAndSignPartyA(payload: Omit<AccidentReport, 'id' | 'reference' | 'partyBInvitationToken' | 'partyBVerificationCode' | 'partyBInvitationUrl' | 'partyB' | 'status' | 'createdAt' | 'updatedAt'>): Observable<AccidentReport> {
    if (!environment.useMockApi) {
      return this.http.post<AccidentReport>(`${environment.apiBaseUrl}/accident-reports`, payload);
    }

    const token = `INV-${Math.random().toString(36).substring(2, 8).toUpperCase()}-2026`;
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const now = new Date().toISOString();

    const created: AccidentReport = {
      ...payload,
      id: `cr-${Date.now()}`,
      reference: `CONST-2026-${Math.floor(1000 + Math.random() * 8999)}`,
      status: 'WAITING_PARTY_B',
      partyBInvitationToken: token,
      partyBVerificationCode: code,
      partyBInvitationUrl: `/tiers/constat/${token}`,
      partyB: {
        circumstances: [],
        impactPoints: [],
        photos: [],
        signed: false,
      },
      createdAt: now,
      updatedAt: now,
    };

    this.mockDb.accidentReports.update((items) => [created, ...items]);
    return of(created).pipe(delay(environment.mockLatencyMs));
  }

  submitPartyBSigned(
    token: string,
    partyBData: {
      driverFullName: string;
      licenseNumber: string;
      phone: string;
      email: string;
      vehicleBrandModel: string;
      registrationNumber: string;
      insuranceCompany: string;
      policyNumber: string;
      circumstances: string[];
      impactPoints: ImpactZone[];
      damageDescription: string;
      observations: string;
      photos: { id: string; name: string; previewUrl: string }[];
    }
  ): Observable<AccidentReport> {
    if (!environment.useMockApi) {
      return this.http.post<AccidentReport>(
        `${environment.apiBaseUrl}/public/accident-reports/${token}/party-b`,
        partyBData
      );
    }

    let updated: AccidentReport | undefined;
    const now = new Date().toISOString();
    this.mockDb.accidentReports.update((items) =>
      items.map((rep) => {
        if (rep.partyBInvitationToken !== token) return rep;
        updated = {
          ...rep,
          status: rep.partyA.signed ? 'SIGNED_BOTH' : 'PARTY_B_COMPLETED',
          partyB: {
            ...partyBData,
            signed: true,
            signedAt: now,
            signatureHash: `SIG-B-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
          },
          updatedAt: now,
        };
        return updated;
      })
    );

    if (!updated) {
      return throwError(() => ({ status: 404, error: { message: 'Constat introuvable.' } }));
    }
    return of(updated).pipe(delay(environment.mockLatencyMs));
  }
}
