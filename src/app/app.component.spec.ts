import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AppComponent } from './app.component';
import { appConfig } from './app.config';
import { AuthService } from './core/auth/auth.service';
import { AccidentReportApiService } from './core/services/accident-report-api.service';
import { ClaimApiService } from './core/services/claim-api.service';
import { LoginComponent } from './features/authentication/login.component';

describe('AutoClaim Application & Services', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [...appConfig.providers],
    }).compileComponents();
  });

  it('crée le composant racine AppComponent et affiche la page de connexion', async () => {
    const fixture = TestBed.createComponent(AppComponent);
    const router = TestBed.inject(Router);
    await router.navigate(['/connexion']);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Connexion à votre espace');

    const loginFixture = TestBed.createComponent(LoginComponent);
    loginFixture.detectChanges();
    expect((loginFixture.nativeElement as HTMLElement).textContent).toContain('AutoClaim');
  });

  it('authentifie un assuré en mode démo et résout sa route par défaut', async () => {
    const auth = TestBed.inject(AuthService);
    const session = await firstValueFrom(auth.loginWithDemoRole('INSURED'));
    expect(session.user.role).toBe('INSURED');
    expect(auth.isAuthenticated()).toBeTrue();
    expect(auth.getDefaultRouteForRole(session.user.role)).toBe('/assure/tableau-de-bord');
    auth.logout(false);
    expect(auth.isAuthenticated()).toBeFalse();
  });

  it('crée un nouveau sinistre via ClaimApiService', async () => {
    const auth = TestBed.inject(AuthService);
    const claimApi = TestBed.inject(ClaimApiService);
    await firstValueFrom(auth.loginWithDemoRole('INSURED'));

    const created = await firstValueFrom(
      claimApi.createClaim({
        vehicleId: 'veh-1',
        contractId: 'ctr-1',
        accidentDate: '2026-12-01',
        accidentLocation: 'Boulevard Voltaire, Paris',
        accidentType: 'Collision avec un tiers',
        description: 'Accrochage pare-chocs avant gauche au carrefour.',
      })
    );

    expect(created.reference).toMatch(/^SIN-2026-/);
    expect(created.status).toBe('DECLARED');
  });

  it('vérifie le code public du constat amiable pour le Conducteur B', async () => {
    const reportApi = TestBed.inject(AccidentReportApiService);
    const valid = await firstValueFrom(
      reportApi.getPublicReportByToken('INV-MAILLOT-2026', '482910')
    );
    expect(valid.reference).toBe('CONST-2026-0918');

    let rejected = false;
    try {
      await firstValueFrom(reportApi.getPublicReportByToken('INV-MAILLOT-2026', '000000'));
    } catch {
      rejected = true;
    }
    expect(rejected).toBeTrue();
  });
});
