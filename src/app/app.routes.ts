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
          import('./shared/components/role-landing.component').then((m) => m.RoleLandingComponent),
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
          import('./shared/components/role-landing.component').then((m) => m.RoleLandingComponent),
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
          import('./shared/components/role-landing.component').then((m) => m.RoleLandingComponent),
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
              import('./shared/components/role-landing.component').then((m) => m.RoleLandingComponent),
            data: { breadcrumb: 'Statistiques globales' },
          },
          {
            path: 'utilisateurs',
            loadComponent: () =>
              import('./shared/components/role-landing.component').then((m) => m.RoleLandingComponent),
            data: { breadcrumb: 'Utilisateurs & Rôles' },
          },
          {
            path: 'documents',
            loadComponent: () =>
              import('./shared/components/role-landing.component').then((m) => m.RoleLandingComponent),
            data: { breadcrumb: 'Documents & RAG' },
          },
          {
            path: 'audit',
            loadComponent: () =>
              import('./shared/components/role-landing.component').then((m) => m.RoleLandingComponent),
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
