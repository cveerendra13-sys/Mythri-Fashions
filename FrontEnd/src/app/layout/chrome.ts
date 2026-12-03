import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { CartService, ToastService, WishlistService } from '../core/services';
import { Icon } from '../shared/icon';

/** Stacked toast notifications. */
@Component({
  selector: 'app-toasts',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="stack" aria-live="polite">
      @for (t of toast.toasts(); track t.id) {
        <div class="toast" [class]="'toast ' + t.type" (click)="toast.dismiss(t.id)">
          <span class="ic"><app-icon [name]="t.type === 'error' ? 'x' : t.type === 'info' ? 'sparkles' : 'check'" [size]="16" /></span>
          {{ t.message }}
        </div>
      }
    </div>
  `,
  styles: `
    .stack {
      position: fixed; z-index: 200; left: 50%; transform: translateX(-50%);
      bottom: calc(24px + var(--bottom-nav-h, 0px)); display: grid; gap: 8px; width: max-content; max-width: calc(100vw - 32px);
    }
    .toast {
      display: flex; align-items: center; gap: 10px; padding: 12px 18px 12px 12px; border-radius: 14px;
      background: var(--c-text); color: var(--c-bg); box-shadow: var(--shadow-lg); font-size: .9rem; font-weight: 500;
      animation: toastIn .4s var(--ease); cursor: pointer;
    }
    .ic { width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; background: var(--c-success); color: #fff; }
    .info .ic { background: var(--c-accent); }
    .error .ic { background: var(--c-danger); }
    @keyframes toastIn { from { opacity: 0; transform: translateY(20px) scale(.95); } }
    @media (max-width: 600px) { .stack { bottom: auto; top: calc(var(--header-h) + 44px); } }
  `,
})
export class Toasts {
  protected readonly toast = inject(ToastService);
}

/** App-style bottom navigation, mobile only. */
@Component({
  selector: 'app-bottom-nav',
  imports: [RouterLink, RouterLinkActive, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav class="bnav" aria-label="Mobile">
      <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }"><app-icon name="home" /><span>Home</span></a>
      <a routerLink="/shop" routerLinkActive="active"><app-icon name="store" /><span>Shop</span></a>
      <a routerLink="/wishlist" routerLinkActive="active">
        <span class="ic-wrap"><app-icon name="heart" />@if (wishlist.count()) {<i>{{ wishlist.count() }}</i>}</span><span>Wishlist</span>
      </a>
      <button (click)="cart.drawerOpen.set(true)">
        <span class="ic-wrap"><app-icon name="bag" />@if (cart.count()) {<i>{{ cart.count() }}</i>}</span><span>Bag</span>
      </button>
      <a routerLink="/account" routerLinkActive="active"><app-icon name="user" /><span>Account</span></a>
    </nav>
  `,
  styles: `
    .bnav { display: none; }
    @media (max-width: 600px) {
      .bnav {
        position: fixed; z-index: 60; left: 0; right: 0; bottom: 0; display: grid; grid-template-columns: repeat(5, 1fr);
        height: calc(var(--bottom-nav-h) + env(safe-area-inset-bottom)); padding-bottom: env(safe-area-inset-bottom);
        background: color-mix(in srgb, var(--c-surface) 90%, transparent); backdrop-filter: blur(14px);
        border-top: 1px solid var(--c-border); box-shadow: 0 -6px 20px rgb(0 0 0 / .06);
      }
      a, button {
        position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px;
        font-size: .68rem; font-weight: 500; color: var(--c-muted); transition: color .2s;
      }
      a::before {
        content: ''; position: absolute; top: 0; left: 30%; right: 30%; height: 3px; border-radius: 0 0 4px 4px;
        background: var(--c-primary); transform: scaleX(0); transition: transform .3s var(--ease);
      }
      a.active { color: var(--c-primary); }
      a.active::before { transform: scaleX(1); }
      a.active app-icon { animation: pop .4s var(--ease); }
      a:active, button:active { transform: scale(.92); }
      .ic-wrap { position: relative; display: inline-flex; }
      i {
        position: absolute; top: -6px; right: -10px; min-width: 16px; height: 16px; padding: 0 4px; border-radius: 999px;
        background: var(--c-primary); color: #fff; font-style: normal; font-size: .62rem; font-weight: 700; display: grid; place-items: center;
      }
    }
  `,
})
export class BottomNav {
  protected readonly cart = inject(CartService);
  protected readonly wishlist = inject(WishlistService);
}

/** Floating back-to-top button with scroll progress ring. */
@Component({
  selector: 'app-back-to-top',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:scroll)': 'onScroll()' },
  template: `
    <button class="btt" [class.show]="progress() > 8" (click)="top()" aria-label="Back to top" [style.--p]="progress()">
      <app-icon name="arrow-up" [size]="18" />
    </button>
    <a class="wa" href="https://wa.me/919876543210?text=Hi%20Mythri%20Fashions!" target="_blank" rel="noopener" aria-label="Chat on WhatsApp">
      <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><path fill="currentColor" d="M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3Zm0 23.7c-2 0-4-.6-5.7-1.6l-.4-.2-3.9 1 1-3.8-.3-.4A10.7 10.7 0 1 1 16 26.7Zm5.9-8c-.3-.2-1.9-1-2.2-1-.3-.1-.5-.2-.7.2l-1 1.2c-.2.2-.4.2-.7.1a8.8 8.8 0 0 1-4.4-3.8c-.3-.6.3-.5 1-1.7.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.4-1.2 1.2-1.2 2.8s1.2 3.2 1.4 3.4c.2.2 2.4 3.6 5.7 5 2.1.9 2.9 1 4 .8.6-.1 1.9-.8 2.2-1.5.3-.8.3-1.4.2-1.5-.1-.2-.3-.3-.6-.4Z"/></svg>
      <span class="wa-tip">Chat with us</span>
    </a>
  `,
  styles: `
    .wa {
      position: fixed; z-index: 55; right: 20px; bottom: 24px; width: 56px; height: 56px; border-radius: 50%;
      display: grid; place-items: center; color: #fff; background: #25d366; box-shadow: 0 10px 24px -8px rgb(37 211 102 / .7);
      transition: transform .3s var(--ease);
    }
    .wa::before { content: ''; position: absolute; inset: 0; border-radius: 50%; background: #25d366; z-index: -1; animation: ping 2.4s ease-out infinite; }
    @keyframes ping { 70%, 100% { transform: scale(1.6); opacity: 0; } }
    .wa:hover { transform: scale(1.08); }
    .wa-tip {
      position: absolute; right: 66px; white-space: nowrap; padding: 6px 12px; border-radius: 8px; font-size: .8rem; font-weight: 600;
      background: var(--c-surface); color: var(--c-text); box-shadow: var(--shadow-md);
      opacity: 0; transform: translateX(8px); transition: opacity .25s, transform .25s; pointer-events: none;
    }
    .wa:hover .wa-tip { opacity: 1; transform: none; }
    .btt {
      position: fixed; z-index: 55; right: 24px; bottom: 92px; width: 48px; height: 48px; border-radius: 50%;
      display: grid; place-items: center; color: var(--c-primary); background: var(--c-surface);
      box-shadow: var(--shadow-md); opacity: 0; transform: translateY(20px) scale(.8); pointer-events: none;
      transition: opacity .3s, transform .35s var(--ease);
    }
    .btt::before {
      content: ''; position: absolute; inset: 0; border-radius: 50%; padding: 3px;
      background: conic-gradient(var(--c-primary) calc(var(--p) * 1%), var(--c-border) 0);
      -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask-composite: exclude;
    }
    .btt.show { opacity: 1; transform: none; pointer-events: auto; }
    .btt:hover { transform: translateY(-4px); }
    @media (max-width: 600px) {
      .wa { bottom: calc(var(--bottom-nav-h) + 14px + env(safe-area-inset-bottom)); right: 14px; width: 50px; height: 50px; }
      .wa-tip { display: none; }
      .btt { bottom: calc(var(--bottom-nav-h) + 74px + env(safe-area-inset-bottom)); right: 18px; width: 42px; height: 42px; }
    }
  `,
})
export class BackToTop {
  protected readonly progress = signal(0);

  protected onScroll(): void {
    const max = document.documentElement.scrollHeight - innerHeight;
    this.progress.set(max > 0 ? Math.round((scrollY / max) * 100) : 0);
  }

  protected top(): void {
    scrollTo({ top: 0, behavior: 'smooth' });
  }
}
