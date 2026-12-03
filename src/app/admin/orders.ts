import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, effect, inject, input, linkedSignal, signal } from '@angular/core';
import { AdminApi, ORDER_STEPS, Order, OrderStatus, errorMessage } from '../core/api';
import { productImg } from '../core/catalog';
import { ProductService, ScrollLockService, ToastService } from '../core/services';
import { ImgFallback } from '../shared/directives';
import { Icon } from '../shared/icon';

const STATUSES: OrderStatus[] = [...ORDER_STEPS, 'Cancelled'];

@Component({
  selector: 'app-admin-orders',
  imports: [CurrencyPipe, DatePipe, Icon, ImgFallback],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'selected.set(null)' },
  template: `
    <div class="adm-head">
      <div>
        <h1>Orders</h1>
        <p>{{ total() }} order{{ total() === 1 ? '' : 's' }}{{ status() ? ' · ' + status() : '' }}</p>
      </div>
      <button class="btn btn-outline btn-sm" (click)="load()"><app-icon name="refresh" [size]="16" /> Refresh</button>
    </div>

    <div class="adm-toolbar">
      <label class="adm-search">
        <app-icon name="search" [size]="16" />
        <input #q placeholder="Order no., name, phone or email" (keyup.enter)="search(q.value)" (search)="search(q.value)" type="search" />
      </label>
      <div class="chips">
        <button class="chip" [class.active]="!status()" (click)="setStatus('')">All</button>
        @for (s of statuses; track s) {
          <button class="chip" [class.active]="status() === s" (click)="setStatus(s)">{{ s }}</button>
        }
      </div>
    </div>

    <section class="adm-card">
      <div class="adm-table-wrap">
        <table class="adm-table">
          <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Payment</th><th>Status</th><th class="num">Total</th></tr></thead>
          <tbody>
            @for (o of orders(); track o.id) {
              <tr class="click" (click)="selected.set(o)" tabindex="0" (keydown.enter)="selected.set(o)">
                <td><b>#{{ o.orderNumber }}</b><div class="muted">{{ o.createdAt | date: 'd MMM y, h:mm a' }}</div></td>
                <td>{{ o.shippingAddress.name }}<div class="muted">{{ o.customerEmail }}</div></td>
                <td>{{ itemCount(o) }}</td>
                <td>{{ o.paymentMethod }}</td>
                <td><span class="status-pill" [class]="'status-pill ' + o.status">{{ o.status }}</span></td>
                <td class="num"><b>{{ o.total | currency: 'INR' : 'symbol' : '1.0-0' }}</b></td>
              </tr>
            } @empty {
              <tr><td colspan="6" class="adm-empty">{{ loading() ? 'Loading…' : 'No orders found.' }}</td></tr>
            }
          </tbody>
        </table>
      </div>
      @if (total() > pageSize) {
        <div class="pager">
          Page {{ page() }} of {{ pages() }}
          <button class="icon-action" [disabled]="page() === 1" (click)="go(page() - 1)" aria-label="Previous"><app-icon name="chevron-left" /></button>
          <button class="icon-action" [disabled]="page() >= pages()" (click)="go(page() + 1)" aria-label="Next"><app-icon name="chevron-right" /></button>
        </div>
      }
    </section>

    @if (selected(); as o) {
      <div class="overlay open" (click)="selected.set(null)"></div>
      <aside class="adm-drawer" role="dialog" aria-modal="true">
        <header class="adm-drawer-head">
          <div><h2>#{{ o.orderNumber }}</h2><small class="muted">{{ o.createdAt | date: 'd MMM y, h:mm a' }}</small></div>
          <button class="icon-action" (click)="selected.set(null)" aria-label="Close"><app-icon name="x" /></button>
        </header>
        <div class="adm-drawer-body">
          <h4>Update status</h4>
          @if (o.status === 'Cancelled') {
            <p class="cancelled">This order was cancelled.</p>
          } @else {
            <div class="flow">
              @for (s of steps; track s; let i = $index) {
                <button class="step" [class.done]="stepIdx(o) >= i" [class.current]="o.status === s" [disabled]="busy()" (click)="setOrderStatus(o, s)">
                  <span><app-icon [name]="stepIdx(o) >= i ? 'check' : 'clock'" [size]="14" [stroke]="2.5" /></span>{{ s }}
                </button>
              }
            </div>
            <button class="btn btn-ghost btn-sm cancel" [disabled]="busy()" (click)="setOrderStatus(o, 'Cancelled')"><app-icon name="x" [size]="16" /> Cancel order &amp; restock</button>
          }

          <h4>Customer &amp; delivery</h4>
          <p class="addr">
            <b>{{ o.shippingAddress.name }}</b> · {{ o.shippingAddress.phone }}<br />
            {{ o.shippingAddress.address }}, {{ o.shippingAddress.city }}, {{ o.shippingAddress.state }} – {{ o.shippingAddress.pincode }}<br />
            <span class="muted">Account: {{ o.customerName }} ({{ o.customerEmail }})</span>
          </p>
          @if (o.notes) { <p class="notes">📝 {{ o.notes }}</p> }

          <h4>Items</h4>
          <ul class="items">
            @for (i of o.items; track $index) {
              <li>
                <span class="adm-thumb"><img [src]="pimg(i, 120)" [alt]="i.productName" appImgFallback /></span>
                <span class="meta"><b>{{ i.productName }}</b><small>{{ i.size }} · {{ i.color }} · × {{ i.qty }}</small></span>
                <b>{{ i.unitPrice * i.qty | currency: 'INR' : 'symbol' : '1.0-0' }}</b>
              </li>
            }
          </ul>
          <dl>
            <div><dt>Subtotal</dt><dd>{{ o.subtotal | currency: 'INR' : 'symbol' : '1.0-0' }}</dd></div>
            @if (o.discount) { <div><dt>Coupon {{ o.coupon }}</dt><dd>-{{ o.discount | currency: 'INR' : 'symbol' : '1.0-0' }}</dd></div> }
            <div><dt>Shipping</dt><dd>{{ o.shipping | currency: 'INR' : 'symbol' : '1.0-0' }}</dd></div>
            <div class="grand"><dt>Total ({{ o.paymentMethod }})</dt><dd>{{ o.total | currency: 'INR' : 'symbol' : '1.0-0' }}</dd></div>
          </dl>
        </div>
      </aside>
    }
  `,
  styles: `
    .chips { display: flex; flex-wrap: wrap; gap: 6px; }
    tr.click { cursor: pointer; }
    h4 { margin: 18px 0 10px; font-family: var(--font-body); font-size: .75rem; letter-spacing: .12em; text-transform: uppercase; color: var(--c-muted); }
    h4:first-child { margin-top: 0; }
    .flow { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; }
    .step {
      display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 10px 4px; border-radius: 12px; font-size: .75rem; font-weight: 600;
      border: 1.5px solid var(--c-border); color: var(--c-muted); transition: all .2s;
    }
    .step span { width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; border: 2px solid var(--c-border); }
    .step:hover:not(:disabled) { border-color: var(--c-primary); color: var(--c-primary); }
    .step.done { color: var(--c-text); }
    .step.done span { background: var(--c-primary); border-color: var(--c-primary); color: #fff; }
    .step.current { border-color: var(--c-primary); background: var(--c-primary-50); }
    .cancel { margin-top: 10px; color: var(--c-danger); }
    .cancelled { color: var(--c-danger); margin: 0; }
    .addr { margin: 0; line-height: 1.7; }
    .notes { margin: 8px 0 0; color: var(--c-muted); }
    .items { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
    .items li { display: flex; align-items: center; gap: 12px; }
    .meta { flex: 1; }
    .meta b { display: block; font-size: .9rem; }
    .meta small { color: var(--c-muted); }
    dl { margin: 16px 0 0; display: grid; gap: 8px; padding-top: 12px; border-top: 1px dashed var(--c-border); }
    dl div { display: flex; justify-content: space-between; }
    dt { color: var(--c-muted); }
    dd { margin: 0; font-weight: 600; }
    .grand { font-size: 1.1rem; }
    .muted { color: var(--c-muted); font-size: .8rem; }
  `,
})
export default class AdminOrders {
  /** Optional ?status= deep-link from the dashboard. */
  readonly statusParam = input<string>(undefined, { alias: 'status' });

  private readonly api = inject(AdminApi);
  private readonly toast = inject(ToastService);
  private readonly products = inject(ProductService);
  private readonly lock = inject(ScrollLockService);
  protected readonly pimg = productImg;
  protected readonly statuses = STATUSES;
  protected readonly steps = ORDER_STEPS;
  protected readonly pageSize = 20;

  protected readonly status = linkedSignal(() => this.statusParam() ?? '');
  protected readonly q = signal('');
  protected readonly page = signal(1);
  protected readonly orders = signal<Order[]>([]);
  protected readonly total = signal(0);
  protected readonly pages = () => Math.max(1, Math.ceil(this.total() / this.pageSize));
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly selected = signal<Order | null>(null);

  constructor() {
    effect(() => {
      this.status();
      this.q();
      this.page();
      this.load();
    });
    effect(() => this.lock.set('order-drawer', !!this.selected()));
  }

  protected load(): void {
    this.loading.set(true);
    this.api
      .orders({ status: this.status(), q: this.q(), page: this.page(), pageSize: this.pageSize })
      .then((r) => {
        this.orders.set(r.items);
        this.total.set(r.total);
      })
      .catch((e) => this.toast.show(errorMessage(e), 'error'))
      .finally(() => this.loading.set(false));
  }

  protected setStatus(s: string): void {
    this.status.set(s);
    this.page.set(1);
  }
  protected search(v: string): void {
    this.q.set(v.trim());
    this.page.set(1);
  }
  protected go(p: number): void {
    this.page.set(p);
  }
  protected itemCount(o: Order): number {
    return o.items.reduce((n, i) => n + i.qty, 0);
  }
  protected stepIdx(o: Order): number {
    return ORDER_STEPS.indexOf(o.status);
  }

  protected async setOrderStatus(o: Order, s: OrderStatus): Promise<void> {
    if (s === o.status) return;
    if (s === 'Cancelled' && !confirm(`Cancel order #${o.orderNumber}? Stock will be returned.`)) return;
    this.busy.set(true);
    try {
      const updated = await this.api.setOrderStatus(o.id, s);
      this.selected.set(updated);
      this.orders.update((list) => list.map((x) => (x.id === o.id ? updated : x)));
      if (s === 'Cancelled') this.products.refresh();
      this.toast.show(`Order #${o.orderNumber} marked ${s}`);
    } catch (e) {
      this.toast.show(errorMessage(e), 'error');
    } finally {
      this.busy.set(false);
    }
  }
}
