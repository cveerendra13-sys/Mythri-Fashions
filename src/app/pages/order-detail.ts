import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ORDER_STEPS, Order, OrderApi, errorMessage } from '../core/api';
import { productImg } from '../core/catalog';
import { ProductService, ToastService } from '../core/services';
import { ImgFallback } from '../shared/directives';
import { Icon } from '../shared/icon';

@Component({
  selector: 'app-order-detail',
  imports: [RouterLink, CurrencyPipe, DatePipe, Icon, ImgFallback],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container wrap">
      <nav class="crumbs"><a routerLink="/">Home</a> / <a routerLink="/account">My Account</a> / <span>Order {{ number() }}</span></nav>

      @if (loading()) {
        <div class="panel skeleton"></div>
      } @else if (order(); as o) {
        @if (placed()) {
          <section class="success">
            <div class="confetti">
              @for (c of confetti; track $index) { <i [style.--x]="c.x" [style.--d]="c.d" [style.--c]="c.c"></i> }
            </div>
            <div class="tick"><app-icon name="check" [size]="38" [stroke]="3" /></div>
            <h1>Thank you! Your order is placed.</h1>
            <p>Order <b>#{{ o.orderNumber }}</b> · We’ll send updates to your phone. Expected delivery in 3–5 days.</p>
          </section>
        }

        <div class="head">
          <div>
            <h2>Order #{{ o.orderNumber }}</h2>
            <small>Placed on {{ o.createdAt | date: 'd MMM y, h:mm a' }} · {{ o.paymentMethod === 'COD' ? 'Cash on Delivery' : 'UPI on Delivery' }}</small>
          </div>
          <span class="status-pill" [class]="'status-pill ' + o.status">{{ o.status }}</span>
        </div>

        @if (o.status !== 'Cancelled') {
          <ol class="track">
            @for (s of steps; track s; let i = $index) {
              <li [class.done]="i <= stepIndex()" [class.current]="i === stepIndex()">
                <span class="dot"><app-icon [name]="i <= stepIndex() ? 'check' : 'clock'" [size]="14" [stroke]="2.5" /></span>
                {{ s }}
              </li>
            }
          </ol>
        } @else {
          <div class="cancelled"><app-icon name="x" [size]="18" /> This order was cancelled. Any stock has been returned.</div>
        }

        <div class="grid">
          <section class="panel">
            <h3>Items</h3>
            <ul class="items">
              @for (i of o.items; track $index) {
                <li>
                  <a class="thumb" [routerLink]="['/product', i.productId]"><img [src]="pimg(i, 200)" [alt]="i.productName" appImgFallback /></a>
                  <span class="meta">
                    <a [routerLink]="['/product', i.productId]"><b>{{ i.productName }}</b></a>
                    <small>Size {{ i.size }} · {{ i.color }} · Qty {{ i.qty }}</small>
                  </span>
                  <b>{{ i.unitPrice * i.qty | currency: 'INR' : 'symbol' : '1.0-0' }}</b>
                </li>
              }
            </ul>
          </section>

          <aside class="side">
            <section class="panel">
              <h3>Delivery address</h3>
              <p class="addr">
                <b>{{ o.shippingAddress.name }}</b><br />
                {{ o.shippingAddress.address }}<br />
                {{ o.shippingAddress.city }}, {{ o.shippingAddress.state }} – {{ o.shippingAddress.pincode }}<br />
                📞 {{ o.shippingAddress.phone }}
              </p>
              @if (o.notes) { <p class="notes">📝 {{ o.notes }}</p> }
            </section>
            <section class="panel">
              <h3>Payment summary</h3>
              <dl>
                <div><dt>Subtotal</dt><dd>{{ o.subtotal | currency: 'INR' : 'symbol' : '1.0-0' }}</dd></div>
                @if (o.discount) { <div class="green"><dt>Coupon {{ o.coupon }}</dt><dd>-{{ o.discount | currency: 'INR' : 'symbol' : '1.0-0' }}</dd></div> }
                <div><dt>Shipping</dt><dd>{{ o.shipping ? (o.shipping | currency: 'INR' : 'symbol' : '1.0-0') : 'FREE' }}</dd></div>
                <div class="grand"><dt>Total</dt><dd>{{ o.total | currency: 'INR' : 'symbol' : '1.0-0' }}</dd></div>
              </dl>
            </section>
            <div class="actions">
              @if (o.status === 'Placed' || o.status === 'Confirmed') {
                <button class="btn btn-outline btn-block" (click)="cancel()" [disabled]="busy()">Cancel order</button>
              }
              <a routerLink="/shop" class="btn btn-primary btn-block">Continue shopping</a>
            </div>
          </aside>
        </div>
      } @else {
        <div class="empty-state">
          <div class="empty-icon"><app-icon name="search" [size]="36" /></div>
          <h3>Order not found</h3>
          <p>{{ error() || 'We couldn’t find this order on your account.' }}</p>
          <a routerLink="/account" class="btn btn-primary">My orders</a>
        </div>
      }
    </div>
  `,
  styles: `
    .wrap { padding-top: 24px; }
    .crumbs { margin-bottom: 18px; }
    .skeleton { height: 320px; animation: pulse 1.2s ease-in-out infinite; }
    @keyframes pulse { 50% { opacity: .5; } }
    .success {
      position: relative; overflow: hidden; text-align: center; padding: 40px 20px; margin-bottom: 24px; border-radius: 24px; color: #fff;
      background: radial-gradient(circle at 20% 0%, var(--c-plum-700), var(--c-plum-900) 70%);
    }
    .success h1 { color: #fbe3a1; font-family: var(--font-brand); font-weight: 600; margin: 0 0 8px; font-size: clamp(1.4rem, 3vw, 2rem); }
    .success p { margin: 0; color: #eadbe4; }
    .tick { width: 80px; height: 80px; margin: 0 auto 14px; border-radius: 50%; display: grid; place-items: center; background: var(--c-success); animation: pop .6s var(--ease) both; }
    .confetti i { position: absolute; top: -12px; left: var(--x); width: 8px; height: 14px; border-radius: 2px; background: var(--c); animation: fall 2.6s var(--d) ease-in forwards; }
    @keyframes fall { to { transform: translateY(360px) rotate(720deg); opacity: 0; } }
    .head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 18px; }
    .head h2 { margin: 0; font-size: 1.5rem; }
    .head small { color: var(--c-muted); }
    .track { list-style: none; padding: 0; margin: 0 0 24px; display: grid; grid-template-columns: repeat(5, 1fr); counter-reset: s; }
    .track li { position: relative; display: flex; flex-direction: column; align-items: center; gap: 8px; font-size: .82rem; color: var(--c-muted); text-align: center; }
    .track li::before { content: ''; position: absolute; top: 14px; left: -50%; right: 50%; height: 3px; background: var(--c-border); z-index: 0; }
    .track li:first-child::before { display: none; }
    .track li.done::before { background: var(--c-primary); }
    .dot { position: relative; z-index: 1; width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; background: var(--c-surface); border: 2px solid var(--c-border); }
    .done { color: var(--c-text) !important; font-weight: 600; }
    .done .dot { background: var(--c-primary); border-color: var(--c-primary); color: #fff; }
    .current .dot { box-shadow: 0 0 0 6px var(--c-primary-50); }
    .cancelled { display: flex; gap: 8px; align-items: center; padding: 14px 16px; border-radius: 14px; margin-bottom: 20px; background: #fde8e8; color: #b42318; }
    .grid { display: grid; grid-template-columns: 1fr 360px; gap: 20px; align-items: start; }
    .side { display: grid; gap: 16px; }
    .items { list-style: none; margin: 0; padding: 0; display: grid; gap: 14px; }
    .items li { display: flex; align-items: center; gap: 14px; }
    .thumb { width: 64px; height: 80px; border-radius: 10px; overflow: hidden; flex-shrink: 0; background: var(--c-surface-2); }
    .meta { flex: 1; display: grid; gap: 2px; }
    .meta a:hover { color: var(--c-primary); }
    .meta small { color: var(--c-muted); }
    .addr { margin: 0; line-height: 1.7; color: var(--c-muted); }
    .addr b { color: var(--c-text); }
    .notes { margin: 10px 0 0; font-size: .88rem; color: var(--c-muted); }
    dl { margin: 0; display: grid; gap: 10px; }
    dl div { display: flex; justify-content: space-between; }
    dt { color: var(--c-muted); }
    dd { margin: 0; font-weight: 600; }
    .green dt, .green dd { color: var(--c-success); }
    .grand { padding-top: 10px; border-top: 1px dashed var(--c-border); font-size: 1.1rem; }
    .actions { display: grid; gap: 8px; }
    @media (max-width: 900px) { .grid { grid-template-columns: 1fr; } }
    @media (max-width: 600px) { .track li { font-size: .68rem; } .dot { width: 26px; height: 26px; } .track li::before { top: 12px; } }
  `,
})
export default class OrderDetail {
  readonly number = input.required<string>();
  readonly placedParam = input<string>(undefined, { alias: 'placed' });

  private readonly api = inject(OrderApi);
  private readonly toast = inject(ToastService);
  private readonly products = inject(ProductService);
  protected readonly pimg = productImg;
  protected readonly steps = ORDER_STEPS;

  protected readonly order = signal<Order | null>(null);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly placed = computed(() => this.placedParam() === '1');
  protected readonly stepIndex = computed(() => {
    const s = this.order()?.status;
    return s ? ORDER_STEPS.indexOf(s) : -1;
  });
  protected readonly confetti = Array.from({ length: 40 }, (_, i) => ({
    x: `${(i * 37) % 100}%`,
    d: `${(i % 9) * 0.08}s`,
    c: ['#fbe3a1', '#c99a3b', '#e38a96', '#ffffff', '#d98bc4'][i % 5],
  }));

  constructor() {
    effect(() => {
      const n = this.number();
      this.loading.set(true);
      this.api
        .get(n)
        .then((o) => this.order.set(o))
        .catch((e) => this.error.set(errorMessage(e)))
        .finally(() => this.loading.set(false));
    });
  }

  protected async cancel(): Promise<void> {
    if (!confirm('Cancel this order?')) return;
    this.busy.set(true);
    try {
      this.order.set(await this.api.cancel(this.number()));
      this.products.refresh();
      this.toast.show('Your order has been cancelled', 'info');
    } catch (e) {
      this.toast.show(errorMessage(e), 'error');
    } finally {
      this.busy.set(false);
    }
  }
}
