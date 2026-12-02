import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, delay, of, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { RepairOrder, RepairOrderStatus } from '../models/expertise.model';
import { MockDatabaseService } from './mock-database.service';

@Injectable({ providedIn: 'root' })
export class RepairOrderApiService {
  private readonly http = inject(HttpClient);
  private readonly mockDb = inject(MockDatabaseService);

  getAssignedOrders(): Observable<RepairOrder[]> {
    if (!environment.useMockApi) {
      return this.http.get<RepairOrder[]>(`${environment.apiBaseUrl}/garage/repair-orders`);
    }
    return of([...this.mockDb.repairOrders()]).pipe(delay(environment.mockLatencyMs));
  }

  updateOrderStatus(
    orderId: string,
    status: RepairOrderStatus,
    garageNotes?: string
  ): Observable<RepairOrder> {
    if (!environment.useMockApi) {
      return this.http.patch<RepairOrder>(`${environment.apiBaseUrl}/garage/repair-orders/${orderId}/status`, {
        status,
        garageNotes,
      });
    }

    const now = new Date().toISOString();
    let updated: RepairOrder | undefined;

    this.mockDb.repairOrders.update((orders) =>
      orders.map((order) => {
        if (order.id !== orderId) return order;
        updated = {
          ...order,
          status,
          garageNotes: garageNotes ?? order.garageNotes,
          startedAt: status === 'IN_PROGRESS' && !order.startedAt ? now : order.startedAt,
          completedAt: status === 'COMPLETED' ? now : order.completedAt,
        };
        return updated;
      })
    );

    if (!updated) {
      return throwError(() => ({ status: 404, error: { message: 'Ordre de réparation introuvable' } }));
    }

    const saved = updated;
    if (status === 'IN_PROGRESS' || status === 'COMPLETED') {
      this.mockDb.claims.update((claims) =>
        claims.map((c) =>
          c.id === saved.claimId
            ? {
                ...c,
                status: status === 'IN_PROGRESS' ? 'REPAIR_IN_PROGRESS' : 'APPROVED',
                updatedAt: now,
                timeline: [
                  ...c.timeline,
                  {
                    id: `tl-${Date.now()}`,
                    timestamp: now,
                    actorName: saved.garageName,
                    actorRole: 'Garagiste',
                    title: status === 'IN_PROGRESS' ? 'Début des travaux confirmé' : 'Fin des travaux confirmée',
                    description: garageNotes || (status === 'IN_PROGRESS' ? 'Véhicule entré en atelier.' : 'Véhicule prêt pour restitution.'),
                    tone: status === 'COMPLETED' ? 'success' : 'warning',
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
