import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';
import { roleGuard } from './core/guards/role.guard';
import { MainLayoutComponent } from './shared/layouts/main-layout.component';
import { PublicLayoutComponent } from './shared/layouts/public-layout.component';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'connexion',
  },
  {
    path: 'connexion',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/authentication/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'tiers',
    component: PublicLayoutComponent,
    children: [
      {
        path: 'constat/:token',
        loadComponent: () =>
          import('./features/third-party/third-party-report.component').then(
            (m) => m.ThirdPartyReportComponent
          ),
        data: { breadcrumb: 'Constat public Conducteur B' },
      },
      {
        path: 'constat-public',
        redirectTo: 'constat/INV-MAILLOT-2026',
        pathMatch: 'full',
      },
    ],
  },
  {
    path: 'erreur',
    component: PublicLayoutComponent,
    children: [
      {
        path: '401',
        loadComponent: () =>
          import('./features/authentication/error-page.component').then((m) => m.ErrorPageComponent),
        data: { code: '401' },
      },
      {
        path: '403',
        loadComponent: () =>
          import('./features/authentication/error-page.component').then((m) => m.ErrorPageComponent),
        data: { code: '403' },
      },
    ],
  },
  {
    path: '',
    component: MainLayoutComponent,
    canActivate: [authGuard],
    children: [
      // Assuré
      {
        path: 'assure',
        canActivate: [roleGuard],
        data: { roles: ['INSURED'], breadcrumb: 'Espace Assuré' },
        children: [
          {
            path: 'tableau-de-bord',
            loadComponent: () =>
              import('./features/insured/insured-dashboard.component').then(
                (m) => m.InsuredDashboardComponent
              ),
            data: { breadcrumb: 'Tableau de bord' },
          },
          {
            path: 'vehicules-contrats',
            loadComponent: () =>
              import('./features/insured/insured-vehicles.component').then(
                (m) => m.InsuredVehiclesComponent
              ),
            data: { breadcrumb: 'Véhicules & Contrats' },
          },
          {
            path: 'declarer',
            loadComponent: () =>
              import('./features/insured/claim-declare.component').then(
                (m) => m.ClaimDeclareComponent
              ),
            data: { breadcrumb: 'Déclarer un sinistre' },
          },
          {
            path: 'sinistres',
            loadComponent: () =>
              import('./features/insured/insured-claims.component').then(
                (m) => m.InsuredClaimsComponent
              ),
            data: { breadcrumb: 'Mes sinistres' },
          },
        ],
      },
      {
        path: 'constat-amiable',
        canActivate: [roleGuard],
        data: { roles: ['INSURED'], breadcrumb: 'Constat amiable numérique' },
        loadComponent: () =>
          import('./features/accident-report/accident-report-wizard.component').then(
            (m) => m.AccidentReportWizardComponent
          ),
      },
      {
        path: 'assistant-rag',
        canActivate: [roleGuard],
        data: { roles: ['INSURED'], breadcrumb: 'Assistant Contrat RAG' },
        loadComponent: () =>
          import('./features/assistant/rag-assistant.component').then(
            (m) => m.RagAssistantComponent
          ),
      },

      // Gestionnaire
      {
        path: 'gestionnaire',
        canActivate: [roleGuard],
        data: { roles: ['MANAGER'], breadcrumb: 'Espace Gestionnaire' },
        children: [
          {
            path: 'tableau-de-bord',
            loadComponent: () =>
              import('./features/manager/manager-dashboard.component').then(
                (m) => m.ManagerDashboardComponent
              ),
            data: { breadcrumb: 'Tableau de bord' },
          },
          {
            path: 'sinistres',
            loadComponent: () =>
              import('./features/manager/manager-claims-list.component').then(
                (m) => m.ManagerClaimsListComponent
              ),
            data: { breadcrumb: 'Dossiers sinistres' },
          },
        ],
      },
      {
        path: 'sinistres/:id',
        canActivate: [roleGuard],
        data: { roles: ['INSURED', 'MANAGER', 'EXPERT'], breadcrumb: 'Détail sinistre' },
        loadComponent: () =>
          import('./features/claims/claim-detail.component').then(
            (m) => m.ClaimDetailComponent
          ),
      },
      {
        path: 'fraude',
        canActivate: [roleGuard],
        data: { roles: ['MANAGER'], breadcrumb: 'Alertes de fraude' },
        loadComponent: () =>
          import('./features/fraud/fraud-alerts.component').then((m) => m.FraudAlertsComponent),
      },

      // Expert
      {
        path: 'expert/tableau-de-bord',
        canActivate: [roleGuard],
        data: { roles: ['EXPERT'], breadcrumb: 'Espace Expert' },
        loadComponent: () =>
          import('./features/expert/expert-dashboard.component').then(
            (m) => m.ExpertDashboardComponent
          ),
      },

      // Garagiste
      {
        path: 'garagiste/ordres',
        canActivate: [roleGuard],
        data: { roles: ['GARAGE'], breadcrumb: 'Ordres de réparation' },
        loadComponent: () =>
          import('./features/garage/garage-orders.component').then((m) => m.GarageOrdersComponent),
      },

      // Administrateur
      {
        path: 'administration',
        canActivate: [roleGuard],
        data: { roles: ['ADMIN'], breadcrumb: 'Administration' },
        children: [
          {
            path: 'tableau-de-bord',
            loadComponent: () =>
              import('./features/administration/admin-dashboard.component').then(
                (m) => m.AdminDashboardComponent
              ),
            data: { breadcrumb: 'Statistiques globales' },
          },
          {
            path: 'utilisateurs',
            loadComponent: () =>
              import('./features/administration/admin-users.component').then(
                (m) => m.AdminUsersComponent
              ),
            data: { breadcrumb: 'Utilisateurs & Rôles' },
          },
          {
            path: 'documents',
            loadComponent: () =>
              import('./features/administration/admin-documents.component').then(
                (m) => m.AdminDocumentsComponent
              ),
            data: { breadcrumb: 'Documents & RAG' },
          },
          {
            path: 'audit',
            loadComponent: () =>
              import('./features/administration/admin-audit.component').then(
                (m) => m.AdminAuditComponent
              ),
            data: { breadcrumb: 'Journal d\'audit' },
          },
        ],
      },
    ],
  },
  {
    path: '**',
    redirectTo: 'connexion',
  },
];
