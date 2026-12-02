import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, delay, of, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../auth/auth.service';
import {
  Claim,
  ClaimStatus,
  CreateClaimPayload,
  InsuranceContract,
  Vehicle,
} from '../models/claim.model';
import { MockDatabaseService } from './mock-database.service';

@Injectable({ providedIn: 'root' })
export class ClaimApiService {
  private readonly http = inject(HttpClient);
  private readonly mockDb = inject(MockDatabaseService);
  private readonly auth = inject(AuthService);

  getMyVehicles(): Observable<Vehicle[]> {
    if (!environment.useMockApi) {
      return this.http.get<Vehicle[]>(`${environment.apiBaseUrl}/insured/vehicles`);
    }
    const uid = this.auth.currentUser()?.id ?? 'usr-insured-1';
    return of(this.mockDb.vehicles().filter((v) => v.ownerId === uid)).pipe(delay(environment.mockLatencyMs));
  }

  getMyContracts(): Observable<InsuranceContract[]> {
    if (!environment.useMockApi) {
      return this.http.get<InsuranceContract[]>(`${environment.apiBaseUrl}/insured/contracts`);
    }
    const uid = this.auth.currentUser()?.id ?? 'usr-insured-1';
    return of(this.mockDb.contracts().filter((c) => c.holderId === uid)).pipe(delay(environment.mockLatencyMs));
  }

  getMyClaims(): Observable<Claim[]> {
    if (!environment.useMockApi) {
      return this.http.get<Claim[]>(`${environment.apiBaseUrl}/insured/claims`);
    }
    const uid = this.auth.currentUser()?.id ?? 'usr-insured-1';
    return of(this.mockDb.claims().filter((c) => c.insuredId === uid)).pipe(delay(environment.mockLatencyMs));
  }

  getAllClaims(): Observable<Claim[]> {
    if (!environment.useMockApi) {
      return this.http.get<Claim[]>(`${environment.apiBaseUrl}/claims`);
    }
    return of([...this.mockDb.claims()]).pipe(delay(environment.mockLatencyMs));
  }

  getClaimById(id: string): Observable<Claim> {
    if (!environment.useMockApi) {
      return this.http.get<Claim>(`${environment.apiBaseUrl}/claims/${id}`);
    }
    const found = this.mockDb.claims().find((c) => c.id === id);
    if (!found) {
      return throwError(() => ({ status: 404, error: { message: 'Sinistre introuvable' } }));
    }
    return of({ ...found }).pipe(delay(environment.mockLatencyMs));
  }

  createClaim(payload: CreateClaimPayload): Observable<Claim> {
    if (!environment.useMockApi) {
      return this.http.post<Claim>(`${environment.apiBaseUrl}/claims`, payload);
    }

    const user = this.auth.currentUser();
    const vehicle = this.mockDb.vehicles().find((v) => v.id === payload.vehicleId);
    const contract = this.mockDb.contracts().find((c) => c.id === payload.contractId);

    const newClaim: Claim = {
      id: `clm-${Date.now()}`,
      reference: `SIN-2026-${Math.floor(1000 + Math.random() * 8999).toString().slice(0, 4)}`,
      insuredId: user?.id ?? 'usr-insured-1',
      insuredName: user ? `${user.firstName} ${user.lastName}` : 'Camille Laurent',
      insuredEmail: user?.email ?? 'camille.laurent@autoclaim.fr',
      insuredPhone: user?.phone ?? '06 14 28 39 50',
      vehicleId: payload.vehicleId,
      vehicleLabel: vehicle ? `${vehicle.brand} ${vehicle.model}` : 'Véhicule assuré',
      registrationNumber: vehicle?.registrationNumber ?? 'XX-000-XX',
      contractId: payload.contractId,
      policyNumber: contract?.policyNumber ?? 'POL-2026',
      accidentDate: payload.accidentDate,
      accidentLocation: payload.accidentLocation,
      accidentType: payload.accidentType,
      description: payload.description,
      status: 'DECLARED',
      riskScore: 14,
      riskLevel: 'LOW',
      proposedLiabilityInsured: 0,
      proposedLiabilityThirdParty: 100,
      liabilityJustification: 'En attente d\'instruction gestionnaire.',
      estimatedAmount: 0,
      accidentReportId: payload.accidentReportId,
      documents: [],
      timeline: [
        {
          id: `tl-${Date.now()}`,
          timestamp: new Date().toISOString(),
          actorName: user ? `${user.firstName} ${user.lastName}` : 'Assuré',
          actorRole: 'Assuré',
          title: 'Sinistre déclaré en ligne',
          description: payload.description,
          tone: 'info',
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.mockDb.claims.update((list) => [newClaim, ...list]);
    return of(newClaim).pipe(delay(environment.mockLatencyMs));
  }

  assignExpert(claimId: string, expertId: string, expertName: string): Observable<Claim> {
    if (!environment.useMockApi) {
      return this.http.post<Claim>(`${environment.apiBaseUrl}/claims/${claimId}/assign-expert`, { expertId });
    }
    return this.updateMockClaim(claimId, (claim) => ({
      ...claim,
      assignedExpertId: expertId,
      assignedExpertName: expertName,
      status: 'EXPERT_ASSIGNED',
      updatedAt: new Date().toISOString(),
      timeline: [
        ...claim.timeline,
        {
          id: `tl-${Date.now()}`,
          timestamp: new Date().toISOString(),
          actorName: this.currentActorName(),
          actorRole: 'Gestionnaire',
          title: 'Expert automobile affecté',
          description: `Mission d'expertise confiée à ${expertName}.`,
          tone: 'info',
        },
      ],
    }));
  }

  updateLiability(
    claimId: string,
    insuredShare: number,
    thirdPartyShare: number,
    justification: string
  ): Observable<Claim> {
    if (!environment.useMockApi) {
      return this.http.patch<Claim>(`${environment.apiBaseUrl}/claims/${claimId}/liability`, {
        proposedLiabilityInsured: insuredShare,
        proposedLiabilityThirdParty: thirdPartyShare,
        liabilityJustification: justification,
      });
    }
    return this.updateMockClaim(claimId, (claim) => ({
      ...claim,
      proposedLiabilityInsured: insuredShare,
      proposedLiabilityThirdParty: thirdPartyShare,
      liabilityJustification: justification,
      updatedAt: new Date().toISOString(),
      timeline: [
        ...claim.timeline,
        {
          id: `tl-${Date.now()}`,
          timestamp: new Date().toISOString(),
          actorName: this.currentActorName(),
          actorRole: 'Gestionnaire',
          title: `Responsabilité modifiée (${insuredShare}% / ${thirdPartyShare}%)`,
          description: justification,
          tone: 'warning',
        },
      ],
    }));
  }

  decideClaim(
    claimId: string,
    decision: 'APPROVE' | 'REJECT',
    note: string
  ): Observable<Claim> {
    if (!environment.useMockApi) {
      return this.http.post<Claim>(`${environment.apiBaseUrl}/claims/${claimId}/decision`, { decision, note });
    }
    const nextStatus: ClaimStatus = decision === 'APPROVE' ? 'APPROVED' : 'REJECTED';
    return this.updateMockClaim(claimId, (claim) => ({
      ...claim,
      status: nextStatus,
      decisionNote: note,
      updatedAt: new Date().toISOString(),
      timeline: [
        ...claim.timeline,
        {
          id: `tl-${Date.now()}`,
          timestamp: new Date().toISOString(),
          actorName: this.currentActorName(),
          actorRole: 'Gestionnaire',
          title: decision === 'APPROVE' ? 'Dossier validé pour indemnisation' : 'Dossier rejeté',
          description: note,
          tone: decision === 'APPROVE' ? 'success' : 'danger',
        },
      ],
    }));
  }

  triggerIndemnification(claimId: string, amount: number): Observable<Claim> {
    if (!environment.useMockApi) {
      return this.http.post<Claim>(`${environment.apiBaseUrl}/claims/${claimId}/indemnify`, { amount });
    }
    return this.updateMockClaim(claimId, (claim) => ({
      ...claim,
      status: 'INDEMNIFIED',
      approvedIndemnityAmount: amount,
      updatedAt: new Date().toISOString(),
      timeline: [
        ...claim.timeline,
        {
          id: `tl-${Date.now()}`,
          timestamp: new Date().toISOString(),
          actorName: this.currentActorName(),
          actorRole: 'Gestionnaire',
          title: 'Indemnisation déclenchée',
          description: `Ordre de règlement de ${amount.toLocaleString('fr-FR')} € émis.`,
          tone: 'success',
        },
      ],
    }));
  }

  private updateMockClaim(claimId: string, mutator: (c: Claim) => Claim): Observable<Claim> {
    let updated: Claim | undefined;
    this.mockDb.claims.update((items) =>
      items.map((item) => {
        if (item.id === claimId) {
          updated = mutator(item);
          return updated;
        }
        return item;
      })
    );
    if (!updated) {
      return throwError(() => ({ status: 404, error: { message: 'Sinistre introuvable' } }));
    }
    return of(updated).pipe(delay(environment.mockLatencyMs));
  }

  private currentActorName(): string {
    const u = this.auth.currentUser();
    return u ? `${u.firstName} ${u.lastName}` : 'Gestionnaire AutoClaim';
  }
}
