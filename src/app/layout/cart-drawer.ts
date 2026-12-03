import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { img, productImg } from '../core/catalog';
import { CartService, FREE_SHIPPING_AT, ScrollLockService } from '../core/services';
import { ImgFallback } from '../shared/directives';
import { Icon } from '../shared/icon';

@Component({
  selector: 'app-cart-drawer',
  imports: [CurrencyPipe, RouterLink, Icon, ImgFallback],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'cart.drawerOpen.set(false)' },
  template: `
    <div class="overlay" [class.open]="cart.drawerOpen()" (click)="cart.drawerOpen.set(false)"></div>
    <aside class="panel" [class.open]="cart.drawerOpen()" aria-label="Shopping bag" [attr.aria-hidden]="!cart.drawerOpen()">
      <header class="head">
        <h3>Your Bag <span>({{ cart.count() }})</span></h3>
        <button class="close" (click)="cart.drawerOpen.set(false)" aria-label="Close bag"><app-icon name="x" /></button>
      </header>

      @if (cart.lines().length) {
        <div class="ship">
          @if (cart.shipping() === 0) {
            <p><app-icon name="truck" [size]="16" /> Yay! You've unlocked <b>free shipping</b> 🎉</p>
          } @else {
            <p>Add <b>{{ freeAt - cart.subtotal() | currency: 'INR' : 'symbol' : '1.0-0' }}</b> more for free shipping</p>
          }
          <div class="progress"><span [style.width.%]="cart.freeShippingProgress()"></span></div>
        </div>

        <ul class="lines">
          @for (l of cart.lines(); track l.productId + l.size + l.color; let i = $index) {
            <li class="line">
              <a class="thumb" [routerLink]="['/product', l.product.id]" (click)="cart.drawerOpen.set(false)">
                <img [src]="pimg(l.product, 200)" [alt]="l.product.name" appImgFallback />
              </a>
              <div class="meta">
                <a class="name" [routerLink]="['/product', l.product.id]" (click)="cart.drawerOpen.set(false)">{{ l.product.name }}</a>
                <small>{{ l.size }} · {{ l.color }}</small>
                <div class="row">
                  <div class="stepper sm">
                    <button (click)="cart.setQty(i, l.qty - 1)" aria-label="Decrease"><app-icon name="minus" [size]="14" /></button>
                    <span>{{ l.qty }}</span>
                    <button (click)="cart.setQty(i, l.qty + 1)" aria-label="Increase"><app-icon name="plus" [size]="14" /></button>
                  </div>
                  <b>{{ l.lineTotal | currency: 'INR' : 'symbol' : '1.0-0' }}</b>
                </div>
              </div>
              <button class="remove" (click)="cart.remove(i)" aria-label="Remove item"><app-icon name="trash" [size]="16" /></button>
            </li>
          }
        </ul>

        <footer class="foot">
          <div class="sum"><span>Subtotal</span><b>{{ cart.subtotal() | currency: 'INR' : 'symbol' : '1.0-0' }}</b></div>
          @if (cart.savings()) {
            <p class="saved">You're saving {{ cart.savings() | currency: 'INR' : 'symbol' : '1.0-0' }} on this order</p>
          }
          <button class="btn btn-primary btn-block btn-lg" (click)="go('/cart')">
            Checkout <app-icon name="arrow-right" [size]="18" />
          </button>
          <button class="btn btn-ghost btn-block" (click)="cart.drawerOpen.set(false)">Continue shopping</button>
        </footer>
      } @else {
        <div class="empty">
          <div class="empty-icon"><app-icon name="bag" [size]="40" /></div>
          <h4>Your bag is empty</h4>
          <p>Looks like you haven't added anything yet.</p>
          <button class="btn btn-primary" (click)="go('/shop')">Start shopping</button>
        </div>
      }
    </aside>
  `,
  styles: `
    .panel {
      position: fixed; top: 0; right: 0; bottom: 0; z-index: 95; width: min(100vw, 420px);
      background: var(--c-surface); display: flex; flex-direction: column; box-shadow: var(--shadow-lg);
      transform: translateX(100%); transition: transform .45s var(--ease); visibility: hidden;
    }
    .panel.open { transform: none; visibility: visible; }
    .head { display: flex; justify-content: space-between; align-items: center; padding: 18px 20px; border-bottom: 1px solid var(--c-border); }
    .head h3 { margin: 0; font-size: 1.3rem; }
    .head span { color: var(--c-muted); font-size: 1rem; font-family: var(--font-body); }
    .close { width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center; transition: background .2s, transform .3s var(--ease); }
    .close:hover { background: var(--c-surface-2); transform: rotate(90deg); }
    .ship { padding: 14px 20px; background: var(--c-primary-50); font-size: .85rem; }
    .ship p { margin: 0 0 8px; display: flex; gap: 6px; align-items: center; }
    .progress { height: 6px; border-radius: 6px; background: color-mix(in srgb, var(--c-primary) 18%, transparent); overflow: hidden; }
    .progress span { display: block; height: 100%; border-radius: inherit; background: linear-gradient(90deg, var(--c-primary), var(--c-accent)); transition: width .6s var(--ease); }
    .lines { list-style: none; margin: 0; padding: 8px 20px; overflow-y: auto; flex: 1; }
    .line { display: flex; gap: 14px; padding: 14px 0; border-bottom: 1px solid var(--c-border); animation: fadeUp .4s var(--ease) both; }
    .thumb { width: 76px; height: 96px; border-radius: 10px; overflow: hidden; flex-shrink: 0; background: var(--c-surface-2); }
    .meta { flex: 1; display: flex; flex-direction: column; gap: 4px; min-width: 0; }
    .name { font-weight: 600; color: var(--c-text); line-height: 1.3; }
    .name:hover { color: var(--c-primary); }
    small { color: var(--c-muted); }
    .row { display: flex; justify-content: space-between; align-items: center; margin-top: auto; }
    .remove { align-self: flex-start; width: 32px; height: 32px; border-radius: 50%; display: grid; place-items: center; color: var(--c-muted); transition: background .2s, color .2s; }
    .remove:hover { background: #fde8e8; color: var(--c-danger); }
    .foot { padding: 16px 20px calc(20px + env(safe-area-inset-bottom)); border-top: 1px solid var(--c-border); display: grid; gap: 8px; }
    .sum { display: flex; justify-content: space-between; font-size: 1.1rem; }
    .saved { margin: 0; color: var(--c-success); font-size: .85rem; font-weight: 500; }
    .empty { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 32px; gap: 6px; }
    .empty-icon { width: 96px; height: 96px; border-radius: 50%; display: grid; place-items: center; background: var(--c-primary-50); color: var(--c-primary); margin-bottom: 8px; animation: float 3s ease-in-out infinite; }
    .empty h4 { margin: 0; font-size: 1.3rem; }
    .empty p { color: var(--c-muted); margin: 0 0 12px; }
  `,
})
export class CartDrawer {
  protected readonly cart = inject(CartService);
  private readonly router = inject(Router);
  private readonly lock = inject(ScrollLockService);
  protected readonly img = img;
  protected readonly pimg = productImg;
  protected readonly freeAt = FREE_SHIPPING_AT;

  constructor() {
    effect(() => this.lock.set('cart', this.cart.drawerOpen()));
  }

  protected go(path: string): void {
    this.cart.drawerOpen.set(false);
    this.router.navigateByUrl(path);
  }
}
