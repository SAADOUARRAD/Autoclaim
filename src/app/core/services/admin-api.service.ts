import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, delay, of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../auth/auth.service';
import { RolePermissionMatrix, UserProfile, UserRole } from '../models/auth.model';
import { AuditLogEntry, ContractPdfDocument } from '../models/rag.model';
import { MockDatabaseService } from './mock-database.service';

@Injectable({ providedIn: 'root' })
export class AdminApiService {
  private readonly http = inject(HttpClient);
  private readonly mockDb = inject(MockDatabaseService);
  private readonly auth = inject(AuthService);

  getUsers(): Observable<UserProfile[]> {
    if (!environment.useMockApi) {
      return this.http.get<UserProfile[]>(`${environment.apiBaseUrl}/admin/users`);
    }
    return of([...this.mockDb.users()]).pipe(delay(environment.mockLatencyMs));
  }

  createUser(payload: {
    firstName: string;
    lastName: string;
    email: string;
    role: UserRole;
    phone: string;
    departmentOrAgency?: string;
  }): Observable<UserProfile> {
    if (!environment.useMockApi) {
      return this.http.post<UserProfile>(`${environment.apiBaseUrl}/admin/users`, payload);
    }

    const created: UserProfile = {
      id: `usr-${Date.now()}`,
      ...payload,
      active: true,
      createdAt: new Date().toISOString(),
    };
    this.mockDb.users.update((list) => [created, ...list]);
    this.appendAudit('USER_CREATED', 'USER', created.email, `Création du compte ${created.role}.`);
    return of(created).pipe(delay(environment.mockLatencyMs));
  }

  toggleUserActive(userId: string): Observable<UserProfile> {
    if (!environment.useMockApi) {
      return this.http.patch<UserProfile>(`${environment.apiBaseUrl}/admin/users/${userId}/toggle-active`, {});
    }

    let updated!: UserProfile;
    this.mockDb.users.update((list) =>
      list.map((u) => {
        if (u.id === userId) {
          updated = { ...u, active: !u.active };
          return updated;
        }
        return u;
      })
    );
    this.appendAudit(
      updated.active ? 'USER_ACTIVATED' : 'USER_SUSPENDED',
      'USER',
      updated.email,
      `Statut modifié à ${updated.active ? 'Actif' : 'Suspendu'}.`
    );
    return of(updated).pipe(delay(environment.mockLatencyMs));
  }

  getRolePermissions(): Observable<RolePermissionMatrix[]> {
    if (!environment.useMockApi) {
      return this.http.get<RolePermissionMatrix[]>(`${environment.apiBaseUrl}/admin/roles`);
    }
    return of(this.mockDb.rolePermissions).pipe(delay(150));
  }

  getContractDocuments(): Observable<ContractPdfDocument[]> {
    if (!environment.useMockApi) {
      return this.http.get<ContractPdfDocument[]>(`${environment.apiBaseUrl}/admin/rag-documents`);
    }
    return of([...this.mockDb.contractDocuments()]).pipe(delay(environment.mockLatencyMs));
  }

  uploadContractPdf(payload: {
    title: string;
    policyType: string;
    version: string;
    fileName: string;
    fileSizeKb: number;
  }): Observable<ContractPdfDocument> {
    if (!environment.useMockApi) {
      const formData = new FormData();
      formData.append('title', payload.title);
      formData.append('policyType', payload.policyType);
      formData.append('version', payload.version);
      return this.http.post<ContractPdfDocument>(`${environment.apiBaseUrl}/admin/rag-documents`, formData);
    }

    const user = this.auth.currentUser();
    const doc: ContractPdfDocument = {
      id: `pdf-${Date.now()}`,
      title: payload.title,
      policyType: payload.policyType,
      version: payload.version,
      fileName: payload.fileName,
      fileSizeKb: payload.fileSizeKb,
      uploadedAt: new Date().toISOString(),
      uploadedBy: user ? `${user.firstName} ${user.lastName}` : 'Claire Dubois',
      indexingStatus: 'INDEXING',
      chunkCount: 0,
      pageCount: Math.max(12, Math.round(payload.fileSizeKb / 45)),
    };

    this.mockDb.contractDocuments.update((docs) => [doc, ...docs]);
    this.appendAudit('UPLOAD_CONTRACT_PDF', 'DOCUMENT_RAG', doc.fileName, `Import PDF (${doc.policyType}).`);

    // Simule la fin d'indexation RAG asynchrone
    setTimeout(() => {
      this.mockDb.contractDocuments.update((docs) =>
        docs.map((d) =>
          d.id === doc.id
            ? { ...d, indexingStatus: 'INDEXED', chunkCount: d.pageCount * 4 }
            : d
        )
      );
    }, 2500);

    return of(doc).pipe(delay(environment.mockLatencyMs));
  }

  getAuditLogs(): Observable<AuditLogEntry[]> {
    if (!environment.useMockApi) {
      return this.http.get<AuditLogEntry[]>(`${environment.apiBaseUrl}/admin/audit-logs`);
    }
    return of([...this.mockDb.auditLogs()]).pipe(delay(environment.mockLatencyMs));
  }

  private appendAudit(action: string, targetType: string, targetRef: string, details: string): void {
    const user = this.auth.currentUser();
    this.mockDb.auditLogs.update((logs) => [
      {
        id: `aud-${Date.now()}`,
        timestamp: new Date().toISOString(),
        actorName: user ? `${user.firstName} ${user.lastName}` : 'Système',
        actorRole: user?.role ?? 'ADMIN',
        action,
        targetType,
        targetRef,
        details,
        ipAddress: '10.24.8.14',
      },
      ...logs,
    ]);
  }
}
