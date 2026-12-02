import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'app-public-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, LucideAngularModule],
  template: `
    <div class="public-shell">
      <header class="public-header">
        <a routerLink="/connexion" class="public-header__brand">
          <div class="public-header__logo">
            <lucide-icon name="shield-check" [size]="20"></lucide-icon>
          </div>
          <div>
            <strong>AutoClaim</strong>
            <span>Portail Sécurisé Sinistres</span>
          </div>
        </a>
        <a routerLink="/connexion" class="ac-btn ac-btn--secondary ac-btn--sm">
          <lucide-icon name="lock" [size]="15"></lucide-icon>
          Espace membre
        </a>
      </header>
      <main class="public-content">
        <router-outlet></router-outlet>
      </main>
    </div>
  `,
  styles: [`
    .public-shell {
      min-height: 100vh;
      background: var(--ac-bg);
      display: flex;
      flex-direction: column;
    }

    .public-header {
      height: 64px;
      background: var(--ac-surface);
      border-bottom: 1px solid var(--ac-border);
      padding: 0 28px;
      display: flex;
      align-items: center;
      justify-content: space-between;

      &__brand {
        display: flex;
        align-items: center;
        gap: 10px;
        color: var(--ac-navy-900);

        strong { display: block; font-family: var(--ac-font-display); font-size: 17px; line-height: 1.1; }
        span { font-size: 11.5px; color: var(--ac-text-muted); }
      }

      &__logo {
        width: 36px;
        height: 36px;
        border-radius: 9px;
        background: var(--ac-navy-900);
        color: #fff;
        display: grid;
        place-items: center;
      }
    }

    .public-content {
      flex: 1;
      padding: 28px 20px 48px;
      max-width: 1040px;
      width: 100%;
      margin: 0 auto;
    }
  `],
})
export class PublicLayoutComponent {}
