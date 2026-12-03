import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, effect, inject, linkedSignal, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { img, productImg } from '../core/catalog';
import {
  CartService,
  ProductService,
  QuickViewService,
  ScrollLockService,
  discountPct,
} from '../core/services';
import { ImgFallback } from '../shared/directives';
import { Icon } from '../shared/icon';
import { Rating } from '../shared/rating';

@Component({
  selector: 'app-quick-view',
  imports: [CurrencyPipe, RouterLink, Icon, Rating, ImgFallback],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'qv.close()' },
  template: `
    @if (qv.product(); as p) {
      <div class="overlay open" (click)="qv.close()"></div>
      <div class="modal" role="dialog" aria-modal="true" [attr.aria-label]="p.name">
        <button class="close" (click)="qv.close()" aria-label="Close"><app-icon name="x" /></button>
        <div class="media"><img [src]="pimg(p, 700)" [alt]="p.name" appImgFallback /></div>
        <div class="body">
          <span class="eyebrow">{{ products.categoryLabel(p.category) }}</span>
          <h3>{{ p.name }}</h3>
          <app-rating [value]="p.rating" [count]="p.reviews" />
          <div class="price-row">
            <span class="price">{{ p.price | currency: 'INR' : 'symbol' : '1.0-0' }}</span>
            @if (off(p)) {
              <span class="mrp">{{ p.mrp | currency: 'INR' : 'symbol' : '1.0-0' }}</span>
              <span class="badge badge-sale">{{ off(p) }}% OFF</span>
            }
          </div>

          <div class="opt">
            <span class="opt-label">Colour: <b>{{ color() }}</b></span>
            <div class="colors">
              @for (c of p.colors; track c.name) {
                <button class="color-dot" [class.active]="color() === c.name" [style.--dot]="c.hex" (click)="color.set(c.name)" [attr.aria-label]="c.name"></button>
              }
            </div>
          </div>

          <div class="opt">
            <span class="opt-label">Size</span>
            <div class="sizes" [class.shake]="shake()">
              @for (s of p.sizes; track s) {
                <button class="size-chip" [class.active]="size() === s" (click)="size.set(s)">{{ s }}</button>
              }
            </div>
            @if (shake()) { <small class="err">Please select a size</small> }
          </div>

          <div class="actions">
            <div class="stepper">
              <button (click)="qty.set(qty() > 1 ? qty() - 1 : 1)" aria-label="Decrease"><app-icon name="minus" [size]="16" /></button>
              <span>{{ qty() }}</span>
              <button (click)="qty.set(qty() < 10 ? qty() + 1 : 10)" aria-label="Increase"><app-icon name="plus" [size]="16" /></button>
            </div>
            <button class="btn btn-primary btn-lg grow" (click)="add()"><app-icon name="bag" [size]="18" /> Add to Bag</button>
          </div>
          <a class="details-link" [routerLink]="['/product', p.id]" (click)="qv.close()">View full details <app-icon name="arrow-right" [size]="16" /></a>
        </div>
      </div>
    }
  `,
  styles: `
    .overlay { z-index: 100; }
    .modal {
      position: fixed; z-index: 101; left: 50%; top: 50%; transform: translate(-50%, -50%);
      width: min(920px, calc(100vw - 32px)); max-height: calc(100vh - 48px); overflow: auto;
      display: grid; grid-template-columns: 1fr 1.1fr; background: var(--c-surface);
      border-radius: 20px; box-shadow: var(--shadow-lg); animation: zoomIn .35s var(--ease);
    }
    .close { position: absolute; top: 12px; right: 12px; z-index: 2; width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center; background: var(--c-surface); box-shadow: var(--shadow-sm); transition: transform .3s var(--ease); }
    .close:hover { transform: rotate(90deg); }
    .media { background: var(--c-surface-2); min-height: 100%; }
    .media img { min-height: 420px; }
    .body { padding: 32px 28px; display: flex; flex-direction: column; gap: 12px; }
    h3 { margin: 0; font-size: 1.7rem; }
    .price-row { display: flex; align-items: center; gap: 10px; }
    .price { font-size: 1.5rem; font-weight: 700; }
    .mrp { color: var(--c-muted); text-decoration: line-through; }
    .opt { display: grid; gap: 8px; }
    .opt-label { font-size: .85rem; color: var(--c-muted); }
    .opt-label b { color: var(--c-text); }
    .colors, .sizes { display: flex; flex-wrap: wrap; gap: 8px; }
    .err { color: var(--c-danger); }
    .actions { display: flex; gap: 10px; margin-top: 6px; }
    .grow { flex: 1; }
    .details-link { display: inline-flex; align-items: center; gap: 6px; font-weight: 600; color: var(--c-primary); }
    .details-link:hover { gap: 10px; }

    @media (max-width: 720px) {
      .modal {
        top: auto; bottom: 0; left: 0; transform: none; width: 100%; max-height: 92vh;
        grid-template-columns: 1fr; border-radius: 22px 22px 0 0; animation: sheetUp .4s var(--ease);
      }
      .media img { min-height: 0; max-height: 42vh; }
      .body { padding: 20px 18px calc(24px + env(safe-area-inset-bottom)); }
      h3 { font-size: 1.35rem; }
    }
  `,
})
export class QuickView {
  protected readonly qv = inject(QuickViewService);
  protected readonly products = inject(ProductService);
  private readonly cart = inject(CartService);
  private readonly lock = inject(ScrollLockService);
  protected readonly img = img;
  protected readonly pimg = productImg;
  protected readonly off = discountPct;

  protected readonly color = linkedSignal(() => this.qv.product()?.colors[0]?.name ?? '');
  protected readonly size = linkedSignal(() => {
    const p = this.qv.product();
    return p && p.sizes.length === 1 ? p.sizes[0] : '';
  });
  protected readonly qty = linkedSignal(() => (this.qv.product(), 1));
  protected readonly shake = signal(false);

  constructor() {
    effect(() => this.lock.set('quickview', !!this.qv.product()));
  }

  protected add(): void {
    const p = this.qv.product();
    if (!p) return;
    if (!this.size()) {
      this.shake.set(true);
      setTimeout(() => this.shake.set(false), 1600);
      return;
    }
    this.cart.add(p, this.size(), this.color(), this.qty());
    this.qv.close();
  }
}
