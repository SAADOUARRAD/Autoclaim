import { Component, computed, inject, signal } from '@angular/core';
import {
  ActivatedRouteSnapshot,
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { LucideAngularModule } from 'lucide-angular';
import { AuthService } from '../../core/auth/auth.service';
import { ROLE_LABELS, UserRole } from '../../core/models/auth.model';
import { NotificationService } from '../../core/services/notification.service';

interface NavItem {
  label: string;
  route: string;
  icon: string;
  roles: UserRole[];
}

interface BreadcrumbItem {
  label: string;
  url: string;
}

const NAV_ITEMS: NavItem[] = [
  // Assuré
  { label: 'Tableau de bord', route: '/assure/tableau-de-bord', icon: 'layout-dashboard', roles: ['INSURED'] },
  { label: 'Véhicules & Contrats', route: '/assure/vehicules-contrats', icon: 'car', roles: ['INSURED'] },
  { label: 'Déclarer un sinistre', route: '/assure/declarer', icon: 'plus', roles: ['INSURED'] },
  { label: 'Constat amiable', route: '/constat-amiable', icon: 'file-text', roles: ['INSURED'] },
  { label: 'Mes sinistres', route: '/assure/sinistres', icon: 'clipboard-list', roles: ['INSURED'] },
  { label: 'Assistant contrat RAG', route: '/assistant-rag', icon: 'bot', roles: ['INSURED'] },

  // Tiers
  { label: 'Constat public Tiers B', route: '/tiers/constat-public', icon: 'file-text', roles: ['THIRD_PARTY'] },

  // Gestionnaire
  { label: 'Tableau de bord', route: '/gestionnaire/tableau-de-bord', icon: 'layout-dashboard', roles: ['MANAGER'] },
  { label: 'Dossiers sinistres', route: '/gestionnaire/sinistres', icon: 'file-text', roles: ['MANAGER'] },
  { label: 'Alertes de fraude', route: '/fraude', icon: 'shield-alert', roles: ['MANAGER'] },

  // Expert
  { label: 'Dossiers à expertiser', route: '/expert/tableau-de-bord', icon: 'scale', roles: ['EXPERT'] },

  // Garagiste
  { label: 'Ordres de réparation', route: '/garagiste/ordres', icon: 'wrench', roles: ['GARAGE'] },

  // Administrateur
  { label: 'Vue globale & Stats', route: '/administration/tableau-de-bord', icon: 'layout-dashboard', roles: ['ADMIN'] },
  { label: 'Utilisateurs & Rôles', route: '/administration/utilisateurs', icon: 'users', roles: ['ADMIN'] },
  { label: 'Documents & RAG', route: '/administration/documents', icon: 'upload', roles: ['ADMIN'] },
  { label: 'Journal d\'audit', route: '/administration/audit', icon: 'activity', roles: ['ADMIN'] },
];

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, LucideAngularModule],
  template: `
    <div class="shell">
      @if (mobileMenuOpen()) {
        <div class="shell__backdrop" (click)="mobileMenuOpen.set(false)"></div>
      }

      <aside class="sidebar" [class.is-open]="mobileMenuOpen()">
        <div class="sidebar__brand">
          <div class="sidebar__logo">
            <lucide-icon name="shield-check" [size]="22"></lucide-icon>
          </div>
          <div>
            <span class="sidebar__name">AutoClaim</span>
            <span class="sidebar__tag">InsurTech Suite</span>
          </div>
        </div>

        <nav class="sidebar__nav" aria-label="Navigation principale">
          <div class="sidebar__section-label">{{ roleLabel() }}</div>
          @for (item of visibleNavItems(); track item.route) {
            <a
              class="sidebar__link"
              [routerLink]="item.route"
              routerLinkActive="is-active"
              (click)="mobileMenuOpen.set(false)"
            >
              <lucide-icon [name]="item.icon" [size]="18"></lucide-icon>
              <span>{{ item.label }}</span>
            </a>
          }
        </nav>

        <div class="sidebar__footer">
          <div class="sidebar__user-card">
            <div class="sidebar__avatar">{{ userInitials() }}</div>
            <div class="sidebar__user-meta">
              <strong>{{ fullName() }}</strong>
              <span>{{ roleLabel() }}</span>
            </div>
          </div>
          <button type="button" class="sidebar__logout" (click)="auth.logout()">
            <lucide-icon name="log-out" [size]="16"></lucide-icon>
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      <div class="workspace">
        <header class="topbar">
          <div class="topbar__left">
            <button
              type="button"
              class="topbar__menu-btn"
              (click)="mobileMenuOpen.set(!mobileMenuOpen())"
              aria-label="Ouvrir le menu"
            >
              <lucide-icon name="menu" [size]="20"></lucide-icon>
            </button>

            <nav class="breadcrumbs" aria-label="Fil d'Ariane">
              <span class="breadcrumbs__root">AutoClaim</span>
              @for (crumb of breadcrumbs(); track crumb.url) {
                <lucide-icon name="chevron-right" [size]="14"></lucide-icon>
                <a [routerLink]="crumb.url" class="breadcrumbs__item">{{ crumb.label }}</a>
              }
            </nav>
          </div>

          <div class="topbar__right">
            <form class="topbar__search" (submit)="onGlobalSearch($event)">
              <lucide-icon name="search" [size]="16"></lucide-icon>
              <input
                type="search"
                [value]="searchTerm()"
                (input)="searchTerm.set($any($event.target).value)"
                placeholder="Rechercher un sinistre (ex: SIN-2026)..."
                aria-label="Rechercher un dossier"
              />
            </form>

            <div class="topbar__notif-wrap">
              <button
                type="button"
                class="topbar__icon-btn"
                (click)="notifOpen.set(!notifOpen())"
                aria-label="Notifications"
              >
                <lucide-icon name="bell" [size]="18"></lucide-icon>
                @if (unreadCount() > 0) {
                  <span class="topbar__badge">{{ unreadCount() }}</span>
                }
              </button>

              @if (notifOpen()) {
                <div class="notif-popover">
                  <div class="notif-popover__head">
                    <strong>Notifications</strong>
                    <button type="button" (click)="notifications.markAllAsRead()">Tout marquer lu</button>
                  </div>
                  <div class="notif-popover__list">
                    @for (n of notifications.notifications(); track n.id) {
                      <div class="notif-popover__item" [class.is-unread]="!n.read">
                        <strong>{{ n.title }}</strong>
                        <p>{{ n.description }}</p>
                        <span>{{ n.timestamp }}</span>
                      </div>
                    }
                  </div>
                </div>
              }
            </div>

            <div class="topbar__profile">
              <div class="topbar__avatar">{{ userInitials() }}</div>
              <div class="topbar__profile-text">
                <strong>{{ fullName() }}</strong>
                <span>{{ auth.currentUser()?.email }}</span>
              </div>
            </div>
          </div>
        </header>

        <main class="main-content">
          <router-outlet></router-outlet>
        </main>
      </div>
    </div>
  `,
  styles: [`
    .shell {
      display: flex;
      min-height: 100vh;
      background: var(--ac-bg);

      &__backdrop {
        display: none;
        position: fixed;
        inset: 0;
        background: rgba(7, 20, 38, 0.52);
        z-index: 900;
      }
    }

    .sidebar {
      width: var(--ac-sidebar-width);
      background: var(--ac-navy-900);
      color: #e2e8f0;
      display: flex;
      flex-direction: column;
      flex-shrink: 0;
      position: sticky;
      top: 0;
      height: 100vh;
      z-index: 950;
      border-right: 1px solid rgba(255, 255, 255, 0.08);

      &__brand {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 20px 20px 18px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      }

      &__logo {
        width: 40px;
        height: 40px;
        border-radius: 10px;
        background: linear-gradient(135deg, var(--ac-blue-600), #1d4ed8);
        display: grid;
        place-items: center;
        color: #fff;
        box-shadow: 0 4px 12px rgba(37, 99, 235, 0.35);
      }

      &__name {
        display: block;
        font-family: var(--ac-font-display);
        font-size: 18px;
        font-weight: 800;
        color: #fff;
        line-height: 1.1;
      }

      &__tag {
        font-size: 11px;
        color: #94a3b8;
        letter-spacing: 0.04em;
        text-transform: uppercase;
      }

      &__nav {
        flex: 1;
        padding: 18px 12px;
        display: flex;
        flex-direction: column;
        gap: 4px;
        overflow-y: auto;
      }

      &__section-label {
        font-size: 11px;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: #64748b;
        font-weight: 700;
        padding: 0 12px 8px;
      }

      &__link {
        display: flex;
        align-items: center;
        gap: 11px;
        padding: 10px 12px;
        border-radius: 8px;
        color: #cbd5e1;
        font-size: 13.5px;
        font-weight: 500;
        transition: background-color 0.15s ease, color 0.15s ease;

        &:hover {
          background: rgba(255, 255, 255, 0.08);
          color: #fff;
        }

        &.is-active {
          background: var(--ac-blue-600);
          color: #fff;
          font-weight: 600;
          box-shadow: 0 2px 8px rgba(37, 99, 235, 0.35);
        }
      }

      &__footer {
        padding: 14px;
        border-top: 1px solid rgba(255, 255, 255, 0.08);
        display: flex;
        flex-direction: column;
        gap: 10px;
      }

      &__user-card {
        display: flex;
        align-items: center;
        gap: 10px;
      }

      &__avatar {
        width: 34px;
        height: 34px;
        border-radius: 8px;
        background: rgba(59, 130, 246, 0.25);
        color: #93c5fd;
        display: grid;
        place-items: center;
        font-weight: 700;
        font-size: 12.5px;
        flex-shrink: 0;
      }

      &__user-meta {
        overflow: hidden;
        strong {
          display: block;
          font-size: 13px;
          color: #fff;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        span {
          font-size: 11.5px;
          color: #94a3b8;
        }
      }

      &__logout {
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        padding: 8px 12px;
        border-radius: 7px;
        border: 1px solid rgba(255, 255, 255, 0.14);
        background: rgba(255, 255, 255, 0.04);
        color: #e2e8f0;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;

        &:hover {
          background: rgba(220, 38, 38, 0.22);
          border-color: rgba(248, 113, 113, 0.4);
          color: #fff;
        }
      }
    }

    .workspace {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
    }

    .topbar {
      height: var(--ac-topbar-height);
      background: var(--ac-surface);
      border-bottom: 1px solid var(--ac-border);
      padding: 0 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      position: sticky;
      top: 0;
      z-index: 800;

      &__left {
        display: flex;
        align-items: center;
        gap: 12px;
        min-width: 0;
      }

      &__menu-btn {
        display: none;
        background: var(--ac-surface-muted);
        border: 1px solid var(--ac-border);
        border-radius: 8px;
        padding: 7px;
        cursor: pointer;
        color: var(--ac-navy-900);
      }

      &__right {
        display: flex;
        align-items: center;
        gap: 14px;
      }

      &__search {
        display: flex;
        align-items: center;
        gap: 8px;
        background: var(--ac-bg);
        border: 1px solid var(--ac-border);
        border-radius: 8px;
        padding: 6px 12px;
        width: 260px;
        color: var(--ac-text-muted);

        input {
          border: none;
          background: transparent;
          outline: none;
          width: 100%;
          font-size: 13px;
          color: var(--ac-text-primary);
        }
      }

      &__notif-wrap {
        position: relative;
      }

      &__icon-btn {
        position: relative;
        width: 38px;
        height: 38px;
        border-radius: 9px;
        border: 1px solid var(--ac-border);
        background: var(--ac-surface);
        color: var(--ac-navy-900);
        display: grid;
        place-items: center;
        cursor: pointer;

        &:hover {
          background: var(--ac-surface-muted);
        }
      }

      &__badge {
        position: absolute;
        top: -4px;
        right: -4px;
        min-width: 18px;
        height: 18px;
        padding: 0 4px;
        border-radius: 999px;
        background: var(--ac-danger);
        color: #fff;
        font-size: 10.5px;
        font-weight: 700;
        display: grid;
        place-items: center;
      }

      &__profile {
        display: flex;
        align-items: center;
        gap: 10px;
        padding-left: 10px;
        border-left: 1px solid var(--ac-border);
      }

      &__avatar {
        width: 34px;
        height: 34px;
        border-radius: 8px;
        background: var(--ac-navy-900);
        color: #fff;
        font-size: 12px;
        font-weight: 700;
        display: grid;
        place-items: center;
      }

      &__profile-text {
        display: flex;
        flex-direction: column;
        strong { font-size: 13px; color: var(--ac-navy-900); line-height: 1.2; }
        span { font-size: 11.5px; color: var(--ac-text-muted); }
      }
    }

    .breadcrumbs {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 13px;
      color: var(--ac-text-muted);
      overflow: hidden;
      white-space: nowrap;

      &__root {
        font-weight: 600;
        color: var(--ac-navy-900);
      }

      &__item {
        color: var(--ac-text-secondary);
        font-weight: 500;
        &:hover { color: var(--ac-blue-600); }
      }
    }

    .notif-popover {
      position: absolute;
      right: 0;
      top: 46px;
      width: 330px;
      background: var(--ac-surface);
      border: 1px solid var(--ac-border);
      border-radius: var(--ac-radius-md);
      box-shadow: var(--ac-shadow-md);
      z-index: 990;
      overflow: hidden;

      &__head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 12px 14px;
        border-bottom: 1px solid var(--ac-border);
        font-size: 13px;

        button {
          background: none;
          border: none;
          color: var(--ac-blue-600);
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
        }
      }

      &__list {
        max-height: 290px;
        overflow-y: auto;
      }

      &__item {
        padding: 11px 14px;
        border-bottom: 1px solid var(--ac-border);
        font-size: 12.5px;

        &.is-unread {
          background: var(--ac-blue-50);
        }

        strong { display: block; color: var(--ac-navy-900); margin-bottom: 2px; }
        p { margin: 0 0 4px; color: var(--ac-text-secondary); }
        span { font-size: 11px; color: var(--ac-text-muted); }
      }
    }

    .main-content {
      flex: 1;
      padding: 26px 28px 40px;
      max-width: 1440px;
      width: 100%;
      margin: 0 auto;
    }

    @media (max-width: 1024px) {
      .shell__backdrop {
        display: block;
      }

      .sidebar {
        position: fixed;
        left: 0;
        top: 0;
        transform: translateX(-100%);
        transition: transform 0.22s ease;

        &.is-open {
          transform: translateX(0);
        }
      }

      .topbar__menu-btn {
        display: grid;
        place-items: center;
      }

      .topbar__search,
      .topbar__profile-text {
        display: none;
      }

      .main-content {
        padding: 18px 16px 32px;
      }
    }
  `],
})
export class MainLayoutComponent {
  readonly auth = inject(AuthService);
  readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);

  readonly mobileMenuOpen = signal(false);
  readonly notifOpen = signal(false);
  readonly searchTerm = signal('');
  readonly breadcrumbs = signal<BreadcrumbItem[]>([]);

  readonly roleLabel = computed(() => {
    const role = this.auth.currentRole();
    return role ? ROLE_LABELS[role] : 'Utilisateur';
  });

  readonly fullName = computed(() => {
    const u = this.auth.currentUser();
    return u ? `${u.firstName} ${u.lastName}` : 'Utilisateur';
  });

  readonly userInitials = computed(() => {
    const u = this.auth.currentUser();
    if (!u) return 'AC';
    return `${u.firstName.charAt(0)}${u.lastName.charAt(0)}`.toUpperCase();
  });

  readonly visibleNavItems = computed(() => {
    const role = this.auth.currentRole();
    if (!role) return [];
    return NAV_ITEMS.filter((item) => item.roles.includes(role));
  });

  readonly unreadCount = computed(
    () => this.notifications.notifications().filter((n) => !n.read).length
  );

  constructor() {
    this.updateBreadcrumbs();
    this.router.events
      .pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        takeUntilDestroyed()
      )
      .subscribe(() => {
        this.notifOpen.set(false);
        this.updateBreadcrumbs();
      });
  }

  onGlobalSearch(event: Event): void {
    event.preventDefault();
    const query = this.searchTerm().trim();
    if (!query) return;

    const role = this.auth.currentRole();
    if (role === 'MANAGER') {
      void this.router.navigate(['/gestionnaire/sinistres'], { queryParams: { q: query } });
    } else if (role === 'INSURED') {
      void this.router.navigate(['/assure/sinistres'], { queryParams: { q: query } });
    } else {
      this.notifications.info('Recherche globale', `Filtre appliqué pour « ${query} »`);
    }
  }

  private updateBreadcrumbs(): void {
    const crumbs: BreadcrumbItem[] = [];
    let current: ActivatedRouteSnapshot | undefined = this.router.routerState.snapshot?.root;
    let url = '';

    while (current) {
      const children: ActivatedRouteSnapshot[] = current.children ?? [];
      if (children.length === 0) break;
      const child: ActivatedRouteSnapshot | undefined = children[0];
      if (!child) break;
      const segment = (child.url ?? []).map((s) => s.path).join('/');
      if (segment) {
        url += `/${segment}`;
      }
      const label = child.data?.['breadcrumb'] as string | undefined;
      if (label && !crumbs.some((c) => c.label === label)) {
        crumbs.push({ label, url: url || '/' });
      }
      current = child;
    }

    this.breadcrumbs.set(crumbs);
  }
}
