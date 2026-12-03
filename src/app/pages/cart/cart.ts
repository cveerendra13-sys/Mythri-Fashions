import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PRODUCTS, img, productImg } from '../../core/catalog';
import { AuthService } from '../../core/api';
import { CartService, FREE_SHIPPING_AT } from '../../core/services';
import { ImgFallback } from '../../shared/directives';
import { Icon } from '../../shared/icon';
import { ProductCard } from '../../shared/product-card';

@Component({
  selector: 'app-cart',
  imports: [RouterLink, CurrencyPipe, Icon, ProductCard, ImgFallback],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page-hero">
      <div class="container">
        <nav class="crumbs"><a routerLink="/">Home</a> / <span>Bag</span></nav>
        <h1>Shopping Bag</h1>
        <div class="steps">
          <span class="step done"><b>1</b> Bag</span><i></i>
          <span class="step"><b>2</b> Checkout</span><i></i>
          <span class="step"><b>3</b> Confirmed</span>
        </div>
      </div>
    </section>

    <div class="container">
      @if (cart.lines().length) {
        <div class="layout">
          <section class="lines">
            @if (cart.shipping() > 0) {
              <div class="ship-note">
                <app-icon name="truck" [size]="18" />
                <span>Add <b>{{ freeAt - cart.subtotal() | currency: 'INR' : 'symbol' : '1.0-0' }}</b> more to get FREE shipping</span>
                <div class="progress"><span [style.width.%]="cart.freeShippingProgress()"></span></div>
              </div>
            }
            @for (l of cart.lines(); track l.productId + l.size + l.color; let i = $index) {
              <article class="line">
                <a class="thumb" [routerLink]="['/product', l.product.id]"><img [src]="pimg(l.product, 300)" [alt]="l.product.name" appImgFallback /></a>
                <div class="meta">
                  <a class="name" [routerLink]="['/product', l.product.id]">{{ l.product.name }}</a>
                  <small>Size: {{ l.size }} · Colour: {{ l.color }}</small>
                  <div class="prices">
                    <b>{{ l.product.price | currency: 'INR' : 'symbol' : '1.0-0' }}</b>
                    @if (l.product.mrp > l.product.price) { <s>{{ l.product.mrp | currency: 'INR' : 'symbol' : '1.0-0' }}</s> }
                  </div>
                  <div class="row">
                    <div class="stepper">
                      <button (click)="cart.setQty(i, l.qty - 1)" aria-label="Decrease"><app-icon name="minus" [size]="16" /></button>
                      <span>{{ l.qty }}</span>
                      <button (click)="cart.setQty(i, l.qty + 1)" aria-label="Increase"><app-icon name="plus" [size]="16" /></button>
                    </div>
                    <button class="remove" (click)="cart.remove(i)"><app-icon name="trash" [size]="16" /> Remove</button>
                  </div>
                </div>
                <b class="total">{{ l.lineTotal | currency: 'INR' : 'symbol' : '1.0-0' }}</b>
              </article>
            }
          </section>

          <aside class="summary">
            <h3>Order Summary</h3>
            <form class="coupon" (submit)="$event.preventDefault(); applyCoupon(code.value)">
              <app-icon name="tag" [size]="18" />
              <input #code placeholder="Coupon code" [value]="cart.coupon() ?? ''" aria-label="Coupon code" />
              <button class="link" type="submit">Apply</button>
            </form>
            <small class="hint">Try <b>MYTHRI10</b> or <b>FESTIVE20</b></small>

            <dl>
              <div><dt>Subtotal ({{ cart.count() }} items)</dt><dd>{{ cart.subtotal() | currency: 'INR' : 'symbol' : '1.0-0' }}</dd></div>
              @if (cart.discount()) {
                <div class="green"><dt>Coupon ({{ cart.coupon() }})</dt><dd>-{{ cart.discount() | currency: 'INR' : 'symbol' : '1.0-0' }}</dd></div>
              }
              <div><dt>Shipping</dt><dd>{{ cart.shipping() ? (cart.shipping() | currency: 'INR' : 'symbol' : '1.0-0') : 'FREE' }}</dd></div>
              <div class="grand"><dt>Total</dt><dd>{{ cart.total() | currency: 'INR' : 'symbol' : '1.0-0' }}</dd></div>
            </dl>
            @if (totalSaved()) {
              <p class="saved">🎉 You save {{ totalSaved() | currency: 'INR' : 'symbol' : '1.0-0' }} on this order</p>
            }
            <a class="btn btn-primary btn-lg btn-block" routerLink="/checkout">
              <app-icon name="shield" [size]="18" /> Proceed to Checkout
            </a>
            @if (!auth.isLoggedIn()) { <p class="login-note">You’ll be asked to sign in or create an account.</p> }
            <div class="trust"><span>🔒 Secure checkout</span><span>UPI · Cards · COD</span></div>
          </aside>
        </div>
      } @else {
        <div class="empty-state">
          <div class="empty-icon"><app-icon name="bag" [size]="40" /></div>
          <h3>Your bag is empty</h3>
          <p>Find something you love from our latest collections.</p>
          <a routerLink="/shop" class="btn btn-primary btn-lg">Start shopping <app-icon name="arrow-right" [size]="18" /></a>
        </div>
        <section class="section">
          <div class="section-head"><div><span class="eyebrow">Popular right now</span><h2>Bestsellers</h2></div></div>
          <div class="product-grid">
            @for (p of bestsellers; track p.id) { <app-product-card [product]="p" /> }
          </div>
        </section>
      }
    </div>

  `,
  styles: `
    .steps { display: flex; align-items: center; gap: 10px; margin-top: 16px; font-size: .85rem; color: var(--c-muted); flex-wrap: wrap; }
    .step { display: inline-flex; align-items: center; gap: 8px; }
    .step b { width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; border: 2px solid var(--c-border); font-size: .75rem; }
    .step.done { color: var(--c-text); font-weight: 600; }
    .step.done b { background: var(--c-primary); border-color: var(--c-primary); color: #fff; }
    .steps i { width: 32px; height: 2px; background: var(--c-border); }

    .layout { display: grid; grid-template-columns: 1fr 380px; gap: 32px; align-items: start; }
    .ship-note { display: grid; grid-template-columns: auto 1fr; gap: 8px 10px; align-items: center; padding: 14px 16px; border-radius: 14px; background: var(--c-primary-50); margin-bottom: 12px; font-size: .9rem; }
    .ship-note app-icon { color: var(--c-primary); }
    .progress { grid-column: 1 / -1; height: 6px; border-radius: 6px; background: color-mix(in srgb, var(--c-primary) 18%, transparent); overflow: hidden; }
    .progress span { display: block; height: 100%; background: linear-gradient(90deg, var(--c-primary), var(--c-accent)); transition: width .6s var(--ease); }

    .line {
      display: grid; grid-template-columns: 110px 1fr auto; gap: 18px; padding: 18px; margin-bottom: 12px;
      border-radius: var(--radius); background: var(--c-surface); border: 1px solid var(--c-border);
      animation: fadeUp .4s var(--ease) both; transition: box-shadow .3s;
    }
    .line:hover { box-shadow: var(--shadow-md); }
    .thumb { aspect-ratio: 3 / 4; border-radius: 12px; overflow: hidden; background: var(--c-surface-2); }
    .meta { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
    .name { font-weight: 600; font-size: 1.05rem; color: var(--c-text); }
    .name:hover { color: var(--c-primary); }
    small { color: var(--c-muted); }
    .prices { display: flex; gap: 8px; align-items: baseline; }
    s { color: var(--c-muted); font-size: .85rem; }
    .row { display: flex; align-items: center; gap: 16px; margin-top: auto; flex-wrap: wrap; }
    .remove { display: inline-flex; align-items: center; gap: 6px; color: var(--c-muted); font-size: .85rem; padding: 6px 10px; border-radius: 8px; transition: all .2s; }
    .remove:hover { color: var(--c-danger); background: #fde8e8; }
    .total { font-size: 1.1rem; }

    .summary {
      position: sticky; top: calc(var(--header-h) + 16px); padding: 24px; border-radius: var(--radius);
      background: var(--c-surface); border: 1px solid var(--c-border); box-shadow: var(--shadow-sm);
    }
    .summary h3 { margin: 0 0 16px; font-size: 1.3rem; }
    .coupon { display: flex; align-items: center; gap: 10px; padding: 10px 14px; border-radius: 12px; border: 1px dashed var(--c-accent); color: var(--c-accent); }
    .coupon input { flex: 1; border: 0; outline: 0; background: none; text-transform: uppercase; color: var(--c-text); font-weight: 600; min-width: 0; }
    .link { color: var(--c-primary); font-weight: 600; }
    .hint { display: block; margin-top: 6px; }
    dl { margin: 20px 0 0; display: grid; gap: 12px; }
    dl div { display: flex; justify-content: space-between; }
    dt { color: var(--c-muted); }
    dd { margin: 0; font-weight: 600; }
    .green dt, .green dd { color: var(--c-success); }
    .grand { padding-top: 14px; border-top: 1px dashed var(--c-border); font-size: 1.2rem; }
    .grand dt { color: var(--c-text); font-weight: 700; }
    .saved { margin: 14px 0 0; padding: 10px; border-radius: 10px; text-align: center; background: #e6f4ea; color: var(--c-success); font-weight: 500; font-size: .9rem; }
    .summary .btn { margin-top: 16px; }
    .trust { display: flex; justify-content: space-between; margin-top: 12px; font-size: .78rem; color: var(--c-muted); }

    .login-note { margin: 10px 0 0; text-align: center; font-size: .8rem; color: var(--c-muted); }

    @media (max-width: 960px) {
      .layout { grid-template-columns: 1fr; }
      .summary { position: static; }
    }
    @media (max-width: 520px) {
      .line { grid-template-columns: 84px 1fr; gap: 12px; padding: 12px; }
      .total { display: none; }
      .name { font-size: .95rem; }
    }
  `,
})
export default class Cart {
  protected readonly cart = inject(CartService);
  protected readonly img = img;
  protected readonly pimg = productImg;
  protected readonly freeAt = FREE_SHIPPING_AT;
  protected readonly auth = inject(AuthService);
  protected readonly bestsellers = PRODUCTS.filter((p) => p.tags.includes('bestseller')).slice(0, 4);
  protected readonly totalSaved = computed(() => this.cart.savings() + this.cart.discount());


  protected applyCoupon(code: string): void {
    if (code.trim()) this.cart.applyCoupon(code);
  }

}
