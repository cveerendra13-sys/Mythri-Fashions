import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminApi, DashboardStats, errorMessage } from '../core/api';
import { productImg } from '../core/catalog';
import { ProductService } from '../core/services';
import { ImgFallback } from '../shared/directives';
import { Icon } from '../shared/icon';

@Component({
  selector: 'app-admin-dashboard',
  imports: [RouterLink, CurrencyPipe, DatePipe, DecimalPipe, Icon, ImgFallback],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="adm-head">
      <div>
        <h1>Dashboard</h1>
        <p>{{ today | date: 'EEEE, d MMMM y' }} · Here’s how Mythri is doing.</p>
      </div>
      <button class="btn btn-outline btn-sm" (click)="load()"><app-icon name="refresh" [size]="16" /> Refresh</button>
    </div>

    @if (error()) { <div class="form-error">{{ error() }}</div> }

    @if (stats(); as s) {
      <!-- Stat tiles -->
      <section class="kpis">
        @for (k of kpis(); track k.label) {
          <a class="kpi adm-card" [routerLink]="k.link" [queryParams]="k.query">
            <span class="k-ic" [class.warn]="k.warn"><app-icon [name]="k.icon" [size]="20" /></span>
            <small>{{ k.label }}</small>
            <b>{{ k.money ? (k.value | currency: 'INR' : 'symbol' : '1.0-0') : (k.value | number) }}</b>
          </a>
        }
      </section>

      <div class="grid2">
        <!-- Revenue, last 7 days (single series → one hue, no legend) -->
        <section class="adm-card chart-card">
          <div class="c-head">
            <h3>Revenue · last 7 days</h3>
            <b>{{ weekTotal() | currency: 'INR' : 'symbol' : '1.0-0' }}</b>
          </div>
          <div class="bars" role="img" [attr.aria-label]="'Daily revenue for the last 7 days, total ' + weekTotal()">
            @for (d of s.last7Days; track $index) {
              <div class="bar-col" tabindex="0">
                <span class="tip"><b>{{ d.revenue | currency: 'INR' : 'symbol' : '1.0-0' }}</b>{{ d.orders }} order{{ d.orders === 1 ? '' : 's' }}</span>
                <span class="bar" [style.height.%]="pct(d.revenue)"></span>
                <small>{{ d.day }}</small>
              </div>
            }
          </div>
          <table class="sr-only">
            <caption>Daily revenue</caption>
            <tr><th>Day</th><th>Revenue</th><th>Orders</th></tr>
            @for (d of s.last7Days; track $index) { <tr><td>{{ d.day }}</td><td>{{ d.revenue }}</td><td>{{ d.orders }}</td></tr> }
          </table>
        </section>

        <!-- Sales by category (single measure → one hue) -->
        <section class="adm-card chart-card">
          <div class="c-head"><h3>Sales by category</h3></div>
          @if (s.salesByCategory.length) {
            <ul class="hbars">
              @for (c of s.salesByCategory; track c.category) {
                <li>
                  <span class="h-label">{{ products.categoryLabel(c.category) }}</span>
                  <span class="h-track" [title]="c.units + ' units'"><span class="h-bar" [style.width.%]="catPct(c.revenue)"></span></span>
                  <b>{{ c.revenue | currency: 'INR' : 'symbol' : '1.0-0' }}</b>
                </li>
              }
            </ul>
          } @else {
            <p class="adm-empty">No sales yet — they’ll appear here after the first order.</p>
          }
        </section>
      </div>

      <div class="grid2">
        <section class="adm-card">
          <div class="c-head pad"><h3>Recent orders</h3><a routerLink="/admin/orders" class="link-arrow">All orders <app-icon name="arrow-right" [size]="14" /></a></div>
          <div class="adm-table-wrap">
            <table class="adm-table">
              <thead><tr><th>Order</th><th>Customer</th><th>Status</th><th class="num">Total</th></tr></thead>
              <tbody>
                @for (o of s.recentOrders; track o.id) {
                  <tr>
                    <td><b>#{{ o.orderNumber }}</b><div class="muted">{{ o.createdAt | date: 'd MMM, h:mm a' }}</div></td>
                    <td>{{ o.customerName }}<div class="muted">{{ o.shippingAddress.city }}</div></td>
                    <td><span class="status-pill" [class]="'status-pill ' + o.status">{{ o.status }}</span></td>
                    <td class="num"><b>{{ o.total | currency: 'INR' : 'symbol' : '1.0-0' }}</b></td>
                  </tr>
                } @empty {
                  <tr><td colspan="4" class="adm-empty">No orders yet.</td></tr>
                }
              </tbody>
            </table>
          </div>
        </section>

        <section class="adm-card">
          <div class="c-head pad"><h3>Low stock</h3><a routerLink="/admin/products" class="link-arrow">Manage <app-icon name="arrow-right" [size]="14" /></a></div>
          <ul class="low">
            @for (p of s.lowStockProducts; track p.id) {
              <li>
                <span class="adm-thumb"><img [src]="pimg(p, 120)" [alt]="p.name" appImgFallback /></span>
                <span class="l-name"><b>{{ p.name }}</b><small>{{ products.categoryLabel(p.category) }}</small></span>
                <span class="stock" [class.low]="(p.stock ?? 0) > 0" [class.out]="(p.stock ?? 0) === 0">
                  {{ p.stock === 0 ? 'Out of stock' : p.stock + ' left' }}
                </span>
              </li>
            } @empty {
              <li class="adm-empty">All products are well stocked 🎉</li>
            }
          </ul>
        </section>
      </div>
    } @else if (!error()) {
      <section class="kpis">@for (n of [1, 2, 3, 4, 5, 6]; track n) { <div class="kpi adm-card skel"></div> }</section>
    }
  `,
  styles: `
    .kpis { display: grid; grid-template-columns: repeat(6, 1fr); gap: 14px; margin-bottom: 18px; }
    .kpi { display: grid; gap: 4px; padding: 18px; transition: transform .25s var(--ease), box-shadow .25s; color: var(--c-text); }
    .kpi:hover { transform: translateY(-3px); box-shadow: var(--shadow-md); }
    .kpi small { color: var(--c-muted); font-size: .8rem; }
    .kpi b { font-size: 1.5rem; font-variant-numeric: tabular-nums; }
    .k-ic { width: 40px; height: 40px; border-radius: 12px; display: grid; place-items: center; margin-bottom: 6px; background: var(--c-primary-50); color: var(--c-primary); }
    .k-ic.warn { background: #fff4d6; color: #9a6b00; }
    .skel { height: 128px; animation: pulse 1.2s ease-in-out infinite; }
    @keyframes pulse { 50% { opacity: .5; } }
    .grid2 { display: grid; grid-template-columns: 1.4fr 1fr; gap: 18px; margin-bottom: 18px; }
    .chart-card { padding: 20px; }
    .c-head { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; margin-bottom: 14px; }
    .c-head.pad { padding: 18px 18px 0; }
    .c-head h3 { margin: 0; font-family: var(--font-body); font-size: 1rem; font-weight: 600; }
    .c-head > b { font-size: 1.2rem; }
    .bars { height: 220px; display: grid; grid-template-columns: repeat(7, 1fr); gap: 10px; align-items: end; border-bottom: 1px solid var(--c-border); padding-top: 34px; }
    .bar-col { position: relative; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; outline: none; }
    .bar { width: min(36px, 70%); min-height: 2px; border-radius: 4px 4px 0 0; background: var(--c-primary); transition: height .6s var(--ease), opacity .2s; }
    .bar-col small { position: absolute; bottom: -24px; font-size: .75rem; color: var(--c-muted); }
    .bars:hover .bar { opacity: .45; }
    .bars .bar-col:hover .bar, .bar-col:focus .bar { opacity: 1; }
    .tip {
      position: absolute; bottom: calc(100% - 30px); z-index: 2; display: grid; text-align: center; padding: 6px 10px; border-radius: 8px;
      background: var(--c-text); color: var(--c-bg); font-size: .75rem; white-space: nowrap; pointer-events: none;
      opacity: 0; transform: translateY(4px); transition: opacity .15s, transform .15s;
    }
    .bar-col:hover .tip, .bar-col:focus .tip { opacity: 1; transform: none; }
    .chart-card:has(.bars) { padding-bottom: 36px; }
    .hbars { list-style: none; margin: 0; padding: 0; display: grid; gap: 14px; }
    .hbars li { display: grid; grid-template-columns: 120px 1fr auto; gap: 12px; align-items: center; font-size: .88rem; }
    .h-label { color: var(--c-text); }
    .h-track { height: 12px; border-radius: 4px; background: var(--c-surface-2); overflow: hidden; }
    .h-bar { display: block; height: 100%; border-radius: 0 4px 4px 0; background: var(--c-primary); transition: width .6s var(--ease); }
    .hbars b { font-variant-numeric: tabular-nums; }
    .low { list-style: none; margin: 0; padding: 10px 18px 18px; display: grid; gap: 10px; }
    .low li { display: flex; align-items: center; gap: 12px; }
    .l-name { flex: 1; min-width: 0; }
    .l-name b { display: block; font-size: .88rem; }
    .l-name small { color: var(--c-muted); }
    @media (max-width: 1200px) { .kpis { grid-template-columns: repeat(3, 1fr); } }
    @media (max-width: 960px) { .grid2 { grid-template-columns: 1fr; } }
    @media (max-width: 520px) { .kpis { grid-template-columns: 1fr 1fr; } .kpi b { font-size: 1.2rem; } .hbars li { grid-template-columns: 90px 1fr auto; } }
  `,
})
export default class Dashboard {
  private readonly api = inject(AdminApi);
  protected readonly products = inject(ProductService);
  protected readonly pimg = productImg;
  protected readonly today = new Date();
  protected readonly stats = signal<DashboardStats | null>(null);
  protected readonly error = signal('');

  protected readonly kpis = computed(() => {
    const s = this.stats();
    if (!s) return [];
    return [
      { label: 'Total revenue', value: s.totalRevenue, money: true, icon: 'tag', link: '/admin/orders' },
      { label: 'Orders today', value: s.ordersToday, icon: 'bag', link: '/admin/orders' },
      { label: 'To fulfil', value: s.pendingOrders, icon: 'truck', link: '/admin/orders', query: { status: 'Placed' }, warn: s.pendingOrders > 0 },
      { label: 'Customers', value: s.customers, icon: 'user', link: '/admin/users' },
      { label: 'Live products', value: s.products, icon: 'store', link: '/admin/products' },
      { label: 'Low stock', value: s.lowStock, icon: 'refresh', link: '/admin/products', warn: s.lowStock > 0 },
    ] as { label: string; value: number; money?: boolean; icon: string; link: string; query?: Record<string, string>; warn?: boolean }[];
  });
  protected readonly weekTotal = computed(() => this.stats()?.last7Days.reduce((n, d) => n + d.revenue, 0) ?? 0);
  private readonly weekMax = computed(() => Math.max(1, ...(this.stats()?.last7Days.map((d) => d.revenue) ?? [1])));
  private readonly catMax = computed(() => Math.max(1, ...(this.stats()?.salesByCategory.map((c) => c.revenue) ?? [1])));

  constructor() {
    this.load();
  }

  protected load(): void {
    this.error.set('');
    this.api
      .stats()
      .then((s) => this.stats.set(s))
      .catch((e) => this.error.set(errorMessage(e)));
  }

  protected pct(v: number): number {
    return (v / this.weekMax()) * 100;
  }
  protected catPct(v: number): number {
    return Math.max(2, (v / this.catMax()) * 100);
  }
}
