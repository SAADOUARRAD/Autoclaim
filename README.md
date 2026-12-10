# AutoClaim — Frontend Angular

Plateforme web intelligente de gestion des sinistres automobiles (**InsurTech / FinTech SaaS**), développée avec **Angular 19** (Standalone Components, Signals, Reactive Forms, Router, `HttpClient`), **Angular Material**, **SCSS**, **Lucide Icons**, **Chart.js** et **QRCode**.

---

## Architecture du projet

```text
src/
  app/
    core/
      auth/           # AuthService (session JWT, refresh token, profils démo)
      guards/         # authGuard, roleGuard, guestGuard
      interceptors/   # authInterceptor (Bearer + refresh), errorInterceptor (401/403/5xx)
      models/         # DTO & interfaces TypeScript par domaine
      services/       # Services API REST découplés + MockDatabaseService
    shared/
      components/     # StatCard, StatusBadge, Timeline, ChartCard, PaginationBar, ConfirmDialog, VehicleImpactPicker, Toast
      layouts/        # MainLayout (sidebar par rôle, topbar, breadcrumbs) & PublicLayout
    features/
      authentication/ # Connexion & pages d'erreur 401/403
      insured/        # Dashboard assuré, véhicules/contrats, déclaration, liste sinistres
      accident-report/# Constat amiable numérique guidé en 9 étapes + QR Code
      third-party/    # Page publique Conducteur B (sans compte, code 6 chiffres)
      claims/         # Détail sinistre multi-sections (9 sections + timeline)
      manager/        # Dashboard gestionnaire + liste filtrable & paginée
      expert/         # Dossiers affectés + formulaire dynamique pièces/main-d'œuvre
      garage/         # Ordres de réparation & suivi des travaux
      fraud/          # Alertes de fraude (score 0-100) + décision humaine motivée
      assistant/      # Assistant RAG sourcé (clauses, document, numéro de page)
      administration/ # Utilisateurs, matrice rôles/permissions, PDFs RAG, journal d'audit, stats
  environments/       # environment.ts / environment.development.ts
```

---

## Lancer le projet en local

```bash
npm install
npm start
```

L'application est accessible sur `http://localhost:4200`.

### Scripts utiles
- `npm run build` : compilation de production (`dist/autoclaim`)
- `npm test` : exécution des tests unitaires Karma / Jasmine

---

## Profils de démonstration (`useMockApi: true`)

Sur la page `/connexion`, des boutons d'accès rapide permettent de tester immédiatement les **6 rôles** :

1. **Assuré** (`camille.laurent@autoclaim.fr`) — Dashboard, véhicules/contrats, déclaration, constat 9 étapes, assistant RAG
2. **Tiers impliqué** (`/tiers/constat/INV-MAILLOT-2026`, code de test : `482910`) — Accès public sans compte
3. **Gestionnaire de sinistres** (`sophie.martin@autoclaim.fr`) — Pilotage KPI/Chart.js, instruction 9 sections, fraude
4. **Expert automobile** (`marc.lefevre@cabinet-expertise.fr`) — Chiffrage dynamique pièces & main-d'œuvre
5. **Garagiste agréé** (`atelier@garage-etoile.fr`) — Ordres de réparation & validation des travaux
6. **Administrateur** (`admin@autoclaim.fr`) — Utilisateurs, permissions, import PDF RAG, journal d'audit

---

## Raccordement au backend Spring Boot

Dans `src/environments/environment.ts` et `src/environments/environment.development.ts` :

```ts
export const environment = {
  production: false,
  appName: 'AutoClaim',
  apiBaseUrl: 'http://localhost:8080/api/v1',
  useMockApi: false, // Passer à false pour appeler l'API REST Spring Boot
  mockLatencyMs: 250,
};
```

### Endpoints REST attendus par les services Angular
- **Auth** : `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`
- **Assuré & Sinistres** : `GET /insured/vehicles`, `GET /insured/contracts`, `GET /insured/claims`, `GET /claims`, `GET /claims/:id`, `POST /claims`, `POST /claims/:id/assign-expert`, `PATCH /claims/:id/liability`, `POST /claims/:id/decision`, `POST /claims/:id/indemnify`
- **Constat amiable & Public Tiers B** : `GET /accident-reports`, `GET /accident-reports/:id`, `POST /accident-reports`, `POST /public/accident-reports/verify`, `POST /public/accident-reports/:token/party-b`
- **Expertise & Garage** : `GET /expert/reports`, `GET /claims/:id/expertise`, `PUT /expert/reports/:id`, `GET /garage/repair-orders`, `PATCH /garage/repair-orders/:id/status`
- **Fraude & RAG** : `GET /fraud/alerts`, `GET /claims/:id/fraud-alerts`, `POST /fraud/alerts/:id/decision`, `POST /rag/ask`
- **Administration** : `GET/POST /admin/users`, `PATCH /admin/users/:id/toggle-active`, `GET /admin/roles`, `GET/POST /admin/rag-documents`, `GET /admin/audit-logs`
