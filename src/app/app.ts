import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { ThemeService } from './core/services';
import { CartDrawer } from './layout/cart-drawer';
import { BackToTop, BottomNav, Toasts } from './layout/chrome';
import { Footer } from './layout/footer';
import { Header } from './layout/header';
import { QuickView } from './layout/quick-view';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Header, Footer, CartDrawer, QuickView, Toasts, BottomNav, BackToTop],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (isAdmin()) {
      <!-- Staff console has its own layout -->
      <router-outlet />
    } @else {
      <a class="skip-link" href="#main">Skip to content</a>
      <app-header />
      <main id="main">
        <router-outlet />
      </main>
      <app-footer />
      <app-cart-drawer />
      <app-quick-view />
      <app-bottom-nav />
      <app-back-to-top />
    }
    <app-toasts />
  `,
})
export class App {
  // Eagerly create the theme service so the saved theme is applied on startup.
  private readonly theme = inject(ThemeService);
  private readonly router = inject(Router);

  protected readonly isAdmin = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects.startsWith('/admin')),
    ),
    { initialValue: location.pathname.startsWith('/admin') },
  );
}
