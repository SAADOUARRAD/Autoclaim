import { Injectable, signal } from '@angular/core';

export interface ToastMessage {
  id: string;
  title: string;
  message?: string;
  type: 'success' | 'error' | 'warning' | 'info';
}

export interface AppNotification {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  read: boolean;
  route?: string;
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly toastsSignal = signal<ToastMessage[]>([]);
  private readonly notificationsSignal = signal<AppNotification[]>([
    {
      id: 'notif-1',
      title: 'Nouveau constat à vérifier',
      description: 'Le dossier SIN-2026-0142 attend la signature du conducteur B.',
      timestamp: 'Il y a 18 min',
      read: false,
      route: '/assure/sinistres',
    },
    {
      id: 'notif-2',
      title: 'Rapport d\'expertise déposé',
      description: 'L\'expert M. Lefèvre a chiffré le sinistre SIN-2026-0138 (3 420 €).',
      timestamp: 'Il y a 2 h',
      read: false,
    },
    {
      id: 'notif-3',
      title: 'Indexation RAG terminée',
      description: 'Conditions Générales Auto 2026 (48 pages) indexées avec succès.',
      timestamp: 'Hier',
      read: true,
    },
  ]);

  readonly toasts = this.toastsSignal.asReadonly();
  readonly notifications = this.notificationsSignal.asReadonly();

  show(type: ToastMessage['type'], title: string, message?: string, durationMs = 4500): void {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    this.toastsSignal.update((list) => [...list, { id, title, message, type }]);

    if (durationMs > 0) {
      setTimeout(() => this.dismissToast(id), durationMs);
    }
  }

  success(title: string, message?: string): void {
    this.show('success', title, message);
  }

  error(title: string, message?: string): void {
    this.show('error', title, message, 6000);
  }

  warning(title: string, message?: string): void {
    this.show('warning', title, message);
  }

  info(title: string, message?: string): void {
    this.show('info', title, message);
  }

  dismissToast(id: string): void {
    this.toastsSignal.update((list) => list.filter((t) => t.id !== id));
  }

  markAllAsRead(): void {
    this.notificationsSignal.update((items) => items.map((n) => ({ ...n, read: true })));
  }

  pushNotification(notification: Omit<AppNotification, 'id' | 'read'>): void {
    this.notificationsSignal.update((items) => [
      {
        ...notification,
        id: `notif-${Date.now()}`,
        read: false,
      },
      ...items,
    ]);
  }
}
