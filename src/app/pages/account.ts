import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService, Order, OrderApi, errorMessage } from '../core/api';
import { productImg } from '../core/catalog';
import { ToastService, WishlistService } from '../core/services';
import { ImgFallback } from '../shared/directives';
import { Icon } from '../shared/icon';

type Tab = 'orders' | 'profile' | 'security';

@Component({
  selector: 'app-account',
  imports: [ReactiveFormsModule, RouterLink, CurrencyPipe, DatePipe, Icon, ImgFallback],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let u = auth.user();
    <section class="page-hero">
      <div class="container hero-row">
        <span class="avatar">{{ initials() }}</span>
        <div>
          <nav class="crumbs"><a routerLink="/">Home</a> / <span>My Account</span></nav>
          <h1>Namaste, {{ u?.name?.split(' ')?.[0] }}!</h1>
          <p>{{ u?.email }} @if (u?.role === 'Admin') { · <b class="staff">Staff account</b> }</p>
        </div>
        <div class="hero-actions">
          @if (auth.isAdmin()) {
            <a routerLink="/admin" class="btn btn-gold"><app-icon name="grid" [size]="18" /> Admin Panel</a>
          }
          <button class="btn btn-outline" (click)="auth.logout()"><app-icon name="logout" [size]="18" /> Sign out</button>
        </div>
      </div>
    </section>

    <div class="container layout">
      <nav class="tabs" role="tablist">
        <button [class.active]="tab() === 'orders'" (click)="tab.set('orders')"><app-icon name="bag" [size]="18" /> My Orders <span>{{ orders().length }}</span></button>
        <button [class.active]="tab() === 'profile'" (click)="tab.set('profile')"><app-icon name="user" [size]="18" /> Profile</button>
        <button [class.active]="tab() === 'security'" (click)="tab.set('security')"><app-icon name="shield" [size]="18" /> Password</button>
        <a routerLink="/wishlist"><app-icon name="heart" [size]="18" /> Wishlist <span>{{ wishlist.count() }}</span></a>
      </nav>

      <section class="content">
        @switch (tab()) {
          @case ('orders') {
            @if (loading()) {
              @for (n of [1, 2]; track n) { <div class="panel skeleton"></div> }
            } @else if (orders().length) {
              @for (o of orders(); track o.id) {
                <a class="order" [routerLink]="['/orders', o.orderNumber]">
                  <div class="o-head">
                    <span><b>#{{ o.orderNumber }}</b><small>{{ o.createdAt | date: 'd MMM y' }} · {{ o.items.length }} item{{ o.items.length > 1 ? 's' : '' }}</small></span>
                    <span class="status-pill" [class]="'status-pill ' + o.status">{{ o.status }}</span>
                  </div>
                  <div class="o-body">
                    <div class="thumbs">
                      @for (i of o.items.slice(0, 4); track $index) {
                        <img [src]="pimg(i, 120)" [alt]="i.productName" appImgFallback />
                      }
                    </div>
                    <b class="o-total">{{ o.total | currency: 'INR' : 'symbol' : '1.0-0' }}</b>
                    <app-icon name="chevron-right" />
                  </div>
                </a>
              }
            } @else {
              <div class="empty-state">
                <div class="empty-icon"><app-icon name="bag" [size]="40" /></div>
                <h3>No orders yet</h3>
                <p>Your orders will appear here once you shop with us.</p>
                <a routerLink="/shop" class="btn btn-primary">Start shopping</a>
              </div>
            }
          }
          @case ('profile') {
            <form class="panel form-grid" [formGroup]="profile" (ngSubmit)="saveProfile()" novalidate>
              <h3>Personal details</h3>
              <label class="form-field" [class.invalid]="profile.controls.name.invalid && profile.controls.name.touched">
                <span>Full name</span>
                <input formControlName="name" />
              </label>
              <label class="form-field" [class.invalid]="profile.controls.phone.invalid && profile.controls.phone.touched">
                <span>Mobile number</span>
                <input formControlName="phone" inputmode="tel" maxlength="10" />
                @if (profile.controls.phone.invalid && profile.controls.phone.touched) { <small class="error">Enter a valid 10-digit number</small> }
              </label>
              <label class="form-field">
                <span>Email <small>(cannot be changed)</small></span>
                <input [value]="u?.email" disabled />
              </label>
              <button class="btn btn-primary" type="submit" [disabled]="busy()">Save changes</button>
            </form>
          }
          @case ('security') {
            <form class="panel form-grid" [formGroup]="password" (ngSubmit)="savePassword()" novalidate>
              <h3>Change password</h3>
              @if (pwError()) { <div class="form-error">{{ pwError() }}</div> }
              <label class="form-field">
                <span>Current password</span>
                <input type="password" formControlName="current" autocomplete="current-password" />
              </label>
              <label class="form-field" [class.invalid]="password.controls.next.invalid && password.controls.next.touched">
                <span>New password</span>
                <input type="password" formControlName="next" autocomplete="new-password" />
                <small class="hint">At least 8 characters</small>
              </label>
              <button class="btn btn-primary" type="submit" [disabled]="busy()">Update password</button>
            </form>
          }
        }
      </section>
    </div>
  `,
  styles: `
    .hero-row { display: flex; align-items: center; gap: 20px; flex-wrap: wrap; }
    .avatar {
      width: 76px; height: 76px; border-radius: 50%; display: grid; place-items: center; font-family: var(--font-brand); font-size: 1.6rem; font-weight: 700;
      color: #fbe3a1; background: linear-gradient(135deg, var(--c-plum-700), var(--c-plum-900)); border: 3px solid var(--c-accent);
    }
    .staff { color: var(--c-accent-700); }
    .hero-actions { margin-left: auto; display: flex; gap: 10px; flex-wrap: wrap; }
    .layout { display: grid; grid-template-columns: 240px 1fr; gap: 28px; align-items: start; }
    .tabs { display: grid; gap: 6px; position: sticky; top: calc(var(--header-h) + 16px); }
    .tabs button, .tabs a {
      display: flex; align-items: center; gap: 10px; padding: 12px 14px; border-radius: 12px; font-weight: 500; text-align: left; color: var(--c-text);
      transition: background .2s, color .2s;
    }
    .tabs span { margin-left: auto; font-size: .75rem; padding: 1px 8px; border-radius: 999px; background: var(--c-surface-2); }
    .tabs button:hover, .tabs a:hover { background: var(--c-surface-2); }
    .tabs .active { background: var(--c-primary); color: #fff; }
    .tabs .active span { background: rgb(255 255 255 / .2); }
    .content { display: grid; gap: 14px; }
    .skeleton { height: 130px; animation: pulse 1.2s ease-in-out infinite; }
    @keyframes pulse { 50% { opacity: .5; } }
    .order {
      display: block; padding: 18px 20px; border-radius: 18px; background: var(--c-surface); border: 1px solid var(--c-border);
      transition: transform .25s var(--ease), box-shadow .25s; animation: fadeUp .4s var(--ease) both;
    }
    .order:hover { transform: translateY(-3px); box-shadow: var(--shadow-md); }
    .o-head { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
    .o-head small { display: block; color: var(--c-muted); }
    .o-body { display: flex; align-items: center; gap: 14px; margin-top: 14px; }
    .thumbs { display: flex; gap: 8px; flex: 1; }
    .thumbs img { width: 52px; height: 64px; border-radius: 8px; }
    .o-total { font-size: 1.1rem; }
    form.panel { max-width: 520px; }
    form h3 { margin: 0; }
    @media (max-width: 800px) {
      .layout { grid-template-columns: 1fr; }
      .tabs { position: static; grid-auto-flow: column; overflow-x: auto; }
      .tabs button, .tabs a { white-space: nowrap; }
      .hero-actions { margin-left: 0; width: 100%; }
      .avatar { width: 60px; height: 60px; font-size: 1.3rem; }
    }
  `,
})
export default class Account {
  protected readonly auth = inject(AuthService);
  protected readonly wishlist = inject(WishlistService);
  private readonly api = inject(OrderApi);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  protected readonly pimg = productImg;

  protected readonly tab = signal<Tab>('orders');
  protected readonly orders = signal<Order[]>([]);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly pwError = signal('');

  protected readonly profile = this.fb.nonNullable.group({
    name: [this.auth.user()?.name ?? '', [Validators.required, Validators.minLength(2)]],
    phone: [this.auth.user()?.phone ?? '', Validators.pattern(/^[6-9]\d{9}$/)],
  });
  protected readonly password = this.fb.nonNullable.group({
    current: ['', Validators.required],
    next: ['', [Validators.required, Validators.minLength(8)]],
  });

  constructor() {
    this.api
      .mine()
      .then((list) => this.orders.set(list))
      .catch((e) => this.toast.show(errorMessage(e), 'error'))
      .finally(() => this.loading.set(false));
  }

  protected initials(): string {
    return (this.auth.user()?.name ?? '?')
      .split(' ')
      .map((w) => w[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  }

  protected async saveProfile(): Promise<void> {
    if (this.profile.invalid) {
      this.profile.markAllAsTouched();
      return;
    }
    this.busy.set(true);
    try {
      const { name, phone } = this.profile.getRawValue();
      await this.auth.updateProfile({ name, phone: phone || null });
      this.toast.show('Profile updated');
    } catch (e) {
      this.toast.show(errorMessage(e), 'error');
    } finally {
      this.busy.set(false);
    }
  }

  protected async savePassword(): Promise<void> {
    if (this.password.invalid) {
      this.password.markAllAsTouched();
      return;
    }
    this.busy.set(true);
    this.pwError.set('');
    try {
      const { current, next } = this.password.getRawValue();
      await this.auth.changePassword(current, next);
      this.password.reset();
      this.toast.show('Password changed successfully');
    } catch (e) {
      this.pwError.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
}
