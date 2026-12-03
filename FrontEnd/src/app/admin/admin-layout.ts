import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/api';
import { ScrollLockService, ThemeService } from '../core/services';
import { Icon } from '../shared/icon';
import { Logo } from '../shared/logo';

/** Back-office shell for company employees (Admin role only — enforced by route guard + API). */
@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon, Logo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="shell">
      <div class="overlay side-overlay" [class.open]="open()" (click)="open.set(false)"></div>
      <aside class="side" [class.open]="open()">
        <a routerLink="/admin" class="brand"><app-logo /></a>
        <span class="badge-staff">Staff Console</span>
        <nav>
          @for (n of nav; track n.path) {
            <a [routerLink]="n.path" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: n.exact }">
              <app-icon [name]="n.icon" [size]="19" /> {{ n.label }}
            </a>
          }
        </nav>
        <div class="side-foot">
          <a routerLink="/" class="store-link"><app-icon name="store" [size]="18" /> View store</a>
          <div class="me">
            <span class="av">{{ (auth.user()?.name ?? '?').charAt(0) }}</span>
            <span><b>{{ auth.user()?.name }}</b><small>{{ auth.user()?.email }}</small></span>
            <button class="out" (click)="auth.logout()" aria-label="Sign out" title="Sign out"><app-icon name="logout" [size]="18" /></button>
          </div>
        </div>
      </aside>

      <div class="main">
        <header class="topbar">
          <button class="icon-action menu" (click)="open.set(true)" aria-label="Open menu"><app-icon name="menu" /></button>
          <span class="crumb">Mythri Fashions · Admin</span>
          <button class="icon-action" (click)="theme.toggle()" aria-label="Toggle theme"><app-icon [name]="theme.dark() ? 'sun' : 'moon'" /></button>
        </header>
        <main class="page"><router-outlet /></main>
      </div>
    </div>
  `,
  styles: `
    .shell { display: grid; grid-template-columns: 260px 1fr; min-height: 100vh; background: var(--c-bg); }
    .side {
      position: sticky; top: 0; height: 100vh; min-width: 0; overflow-y: auto; overflow-x: hidden; display: flex; flex-direction: column; padding: 22px 16px; color: #eadbe4;
      background: linear-gradient(180deg, var(--c-plum-800), var(--c-plum-900)); --logo-size: 46px;
    }
    .brand { padding: 0 6px; }
    .badge-staff {
      align-self: flex-start; margin: 14px 6px 18px; padding: 3px 10px; border-radius: 999px; font-size: .68rem; font-weight: 700;
      letter-spacing: .14em; text-transform: uppercase; color: var(--c-plum-900); background: linear-gradient(135deg, #fbe3a1, #c99a3b);
    }
    nav { display: grid; gap: 4px; }
    nav a {
      display: flex; align-items: center; gap: 12px; padding: 11px 14px; border-radius: 12px; font-weight: 500; color: #eadbe4;
      transition: background .2s, color .2s, transform .2s;
    }
    nav a:hover { background: rgb(255 255 255 / .07); color: #fff; transform: translateX(3px); }
    nav a.active { background: rgb(224 180 92 / .16); color: #fbe3a1; box-shadow: inset 3px 0 0 #e0b45c; }
    .side-foot { margin-top: auto; display: grid; gap: 10px; }
    .store-link { display: flex; align-items: center; gap: 10px; padding: 10px 14px; border-radius: 12px; border: 1px solid rgb(224 180 92 / .3); color: #fbe3a1; }
    .store-link:hover { background: rgb(224 180 92 / .12); }
    .me { display: flex; align-items: center; gap: 10px; padding: 10px; border-radius: 12px; background: rgb(255 255 255 / .06); }
    .me > span:nth-child(2) { flex: 1; min-width: 0; }
    .me b { display: block; font-size: .85rem; color: #fff; }
    .me small { display: block; font-size: .72rem; color: #c9b3c1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .av { width: 36px; height: 36px; border-radius: 50%; display: grid; place-items: center; font-weight: 700; color: var(--c-plum-900); background: #e0b45c; }
    .out { width: 32px; height: 32px; border-radius: 8px; display: grid; place-items: center; color: #eadbe4; }
    .out:hover { background: rgb(255 255 255 / .1); color: #fff; }
    .main { min-width: 0; display: flex; flex-direction: column; }
    .topbar {
      position: sticky; top: 0; z-index: 20; display: flex; align-items: center; gap: 10px; padding: 12px 28px;
      background: color-mix(in srgb, var(--c-bg) 85%, transparent); backdrop-filter: blur(10px); border-bottom: 1px solid var(--c-border);
    }
    .crumb { flex: 1; font-size: .85rem; color: var(--c-muted); }
    .menu { display: none; }
    .page { padding: 28px; max-width: 1400px; width: 100%; }
    .side-overlay { display: none; }
    @media (max-width: 960px) {
      .shell { grid-template-columns: 1fr; }
      .side { position: fixed; z-index: 90; left: 0; width: 270px; transform: translateX(-100%); transition: transform .35s var(--ease); }
      .side.open { transform: none; }
      .side-overlay { display: block; }
      .menu { display: inline-grid; }
      .page { padding: 18px 14px 40px; }
      .topbar { padding: 10px 14px; }
    }
  `,
})
export default class AdminLayout {
  protected readonly auth = inject(AuthService);
  protected readonly theme = inject(ThemeService);
  private readonly lock = inject(ScrollLockService);
  protected readonly open = signal(false);
  protected readonly nav = [
    { path: '/admin', label: 'Dashboard', icon: 'grid', exact: true },
    { path: '/admin/products', label: 'Products', icon: 'tag', exact: false },
    { path: '/admin/orders', label: 'Orders', icon: 'bag', exact: false },
    { path: '/admin/users', label: 'Customers & Staff', icon: 'user', exact: false },
  ];

  constructor() {
    effect(() => this.lock.set('admin-nav', this.open()));
    inject(Router).events.subscribe((e) => {
      if (e instanceof NavigationEnd) this.open.set(false);
    });
  }
}
