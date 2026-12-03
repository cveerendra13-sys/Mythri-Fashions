import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdminApi, AdminUser, AuthService, Role, errorMessage } from '../core/api';
import { ScrollLockService, ToastService } from '../core/services';
import { Icon } from '../shared/icon';

@Component({
  selector: 'app-admin-users',
  imports: [ReactiveFormsModule, CurrencyPipe, DatePipe, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'adding.set(false)' },
  template: `
    <div class="adm-head">
      <div>
        <h1>Customers &amp; Staff</h1>
        <p>{{ customers().length }} customers · {{ staff().length }} staff members with admin access</p>
      </div>
      <button class="btn btn-primary" (click)="openAdd()"><app-icon name="plus" [size]="18" /> Add staff member</button>
    </div>

    <div class="adm-toolbar">
      <div class="seg">
        <button [class.active]="tab() === 'Customer'" (click)="tab.set('Customer')"><app-icon name="user" [size]="16" /> Customers</button>
        <button [class.active]="tab() === 'Admin'" (click)="tab.set('Admin')"><app-icon name="shield" [size]="16" /> Staff (Admin)</button>
      </div>
      <label class="adm-search"><app-icon name="search" [size]="16" /><input #q placeholder="Search name, email or phone" (input)="query.set(q.value)" /></label>
    </div>

    <section class="adm-card">
      <div class="adm-table-wrap">
        <table class="adm-table">
          <thead>
            <tr>
              <th>Name</th><th>Contact</th><th>Joined</th>
              @if (tab() === 'Customer') { <th class="num">Orders</th><th class="num">Spent</th> }
              <th>Active</th><th></th>
            </tr>
          </thead>
          <tbody>
            @for (u of visible(); track u.id) {
              <tr>
                <td>
                  <div class="who"><span class="av" [class.staff]="u.role === 'Admin'">{{ u.name.charAt(0) }}</span>
                    <span><b>{{ u.name }}</b>@if (u.id === me()) { <small class="you">You</small> }</span></div>
                </td>
                <td>{{ u.email }}<div class="muted">{{ u.phone || '—' }}</div></td>
                <td class="muted">{{ u.createdAt | date: 'd MMM y' }}</td>
                @if (tab() === 'Customer') {
                  <td class="num">{{ u.orders }}</td>
                  <td class="num"><b>{{ u.spent | currency: 'INR' : 'symbol' : '1.0-0' }}</b></td>
                }
                <td>
                  <label class="toggle" [class.disabled]="u.id === me()">
                    <input type="checkbox" [checked]="u.isActive" [disabled]="u.id === me()" (change)="toggleActive(u)" />
                    <span class="track"></span>
                  </label>
                </td>
                <td class="num">
                  @if (u.id !== me()) {
                    <button class="btn btn-ghost btn-sm" (click)="toggleRole(u)">
                      {{ u.role === 'Admin' ? 'Remove admin' : 'Make admin' }}
                    </button>
                  }
                </td>
              </tr>
            } @empty {
              <tr><td colspan="7" class="adm-empty">{{ loading() ? 'Loading…' : 'No users found.' }}</td></tr>
            }
          </tbody>
        </table>
      </div>
    </section>
    <p class="note"><app-icon name="shield" [size]="16" /> Only staff members (Admin role) can open this console. Customers sign up themselves on the website and can only browse and order.</p>

    @if (adding()) {
      <div class="overlay open" (click)="adding.set(false)"></div>
      <aside class="adm-drawer" role="dialog" aria-modal="true">
        <header class="adm-drawer-head">
          <h2>Add staff member</h2>
          <button class="icon-action" (click)="adding.set(false)" aria-label="Close"><app-icon name="x" /></button>
        </header>
        <form class="adm-drawer-body form-grid" [formGroup]="form" (ngSubmit)="create()" novalidate id="staff-form">
          <p class="muted">Give a company employee access to the admin console. Share the temporary password with them privately — they can change it from <b>My Account → Password</b>.</p>
          @if (error()) { <div class="form-error">{{ error() }}</div> }
          <label class="form-field" [class.invalid]="bad('name')"><span>Full name</span><input formControlName="name" /></label>
          <label class="form-field" [class.invalid]="bad('email')"><span>Work email</span><input type="email" formControlName="email" /></label>
          <label class="form-field" [class.invalid]="bad('phone')"><span>Mobile <small>(optional)</small></span><input formControlName="phone" maxlength="10" inputmode="tel" /></label>
          <label class="form-field" [class.invalid]="bad('password')">
            <span>Temporary password</span>
            <div class="input-icon">
              <input formControlName="password" />
              <button type="button" (click)="generate()" title="Generate a strong password" aria-label="Generate password"><app-icon name="refresh" [size]="16" /></button>
            </div>
            <small class="hint">At least 8 characters</small>
          </label>
          <div class="form-field">
            <span>Access level</span>
            <div class="seg">
              <button type="button" [class.active]="form.controls.role.value === 'Admin'" (click)="form.controls.role.setValue('Admin')">Admin (staff)</button>
              <button type="button" [class.active]="form.controls.role.value === 'Customer'" (click)="form.controls.role.setValue('Customer')">Customer</button>
            </div>
          </div>
        </form>
        <footer class="adm-drawer-foot">
          <button class="btn btn-ghost" (click)="adding.set(false)">Cancel</button>
          <button class="btn btn-primary" type="submit" form="staff-form" [disabled]="busy()">Create account</button>
        </footer>
      </aside>
    }
  `,
  styles: `
    .seg { display: inline-flex; padding: 3px; border-radius: 12px; background: var(--c-surface-2); }
    .seg button { display: inline-flex; align-items: center; gap: 6px; padding: 8px 14px; border-radius: 9px; font-size: .88rem; font-weight: 500; color: var(--c-muted); }
    .seg button.active { background: var(--c-surface); color: var(--c-primary); box-shadow: var(--shadow-sm); }
    .who { display: flex; align-items: center; gap: 10px; }
    .av { width: 34px; height: 34px; border-radius: 50%; display: grid; place-items: center; font-weight: 700; background: var(--c-primary-50); color: var(--c-primary); }
    .av.staff { background: linear-gradient(135deg, #fbe3a1, #c99a3b); color: var(--c-plum-900); }
    .you { margin-left: 6px; padding: 1px 7px; border-radius: 999px; font-size: .68rem; background: var(--c-surface-2); color: var(--c-muted); }
    .toggle.disabled { opacity: .5; cursor: not-allowed; }
    .note { display: flex; gap: 8px; align-items: center; margin: 14px 2px 0; font-size: .85rem; color: var(--c-muted); }
    .muted { color: var(--c-muted); }
  `,
})
export default class AdminUsers {
  private readonly api = inject(AdminApi);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly lock = inject(ScrollLockService);
  private readonly fb = inject(FormBuilder);

  protected readonly users = signal<AdminUser[]>([]);
  protected readonly loading = signal(true);
  protected readonly tab = signal<Role>('Customer');
  protected readonly query = signal('');
  protected readonly me = computed(() => this.auth.user()?.id);
  protected readonly customers = computed(() => this.users().filter((u) => u.role === 'Customer'));
  protected readonly staff = computed(() => this.users().filter((u) => u.role === 'Admin'));
  protected readonly visible = computed(() => {
    const q = this.query().trim().toLowerCase();
    return (this.tab() === 'Admin' ? this.staff() : this.customers()).filter(
      (u) => !q || u.name.toLowerCase().includes(q) || u.email.includes(q) || (u.phone ?? '').includes(q),
    );
  });

  protected readonly adding = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', Validators.pattern(/^[6-9]\d{9}$/)],
    password: ['', [Validators.required, Validators.minLength(8)]],
    role: ['Admin' as Role],
  });

  constructor() {
    this.load();
    effect(() => this.lock.set('user-drawer', this.adding()));
  }

  private load(): void {
    this.api
      .users()
      .then((u) => this.users.set(u))
      .catch((e) => this.toast.show(errorMessage(e), 'error'))
      .finally(() => this.loading.set(false));
  }

  protected bad(name: 'name' | 'email' | 'phone' | 'password'): boolean {
    const c = this.form.controls[name];
    return c.invalid && c.touched;
  }

  protected openAdd(): void {
    this.form.reset({ role: 'Admin' });
    this.generate();
    this.error.set('');
    this.adding.set(true);
  }

  protected generate(): void {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789@#$%';
    const bytes = crypto.getRandomValues(new Uint32Array(12));
    this.form.controls.password.setValue(Array.from(bytes, (b) => chars[b % chars.length]).join(''));
  }

  protected async create(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.busy.set(true);
    this.error.set('');
    try {
      const v = this.form.getRawValue();
      await this.api.createUser({ ...v, phone: v.phone || undefined });
      this.toast.show(`${v.name} can now sign in as ${v.role === 'Admin' ? 'staff' : 'a customer'}`);
      this.adding.set(false);
      this.tab.set(v.role);
      this.load();
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }

  protected async toggleActive(u: AdminUser): Promise<void> {
    try {
      await this.api.updateUser(u.id, { isActive: !u.isActive });
      this.users.update((list) => list.map((x) => (x.id === u.id ? { ...x, isActive: !u.isActive } : x)));
      this.toast.show(u.isActive ? `${u.name}'s account disabled` : `${u.name}'s account enabled`, 'info');
    } catch (e) {
      this.toast.show(errorMessage(e), 'error');
    }
  }

  protected async toggleRole(u: AdminUser): Promise<void> {
    const role: Role = u.role === 'Admin' ? 'Customer' : 'Admin';
    if (!confirm(role === 'Admin' ? `Give ${u.name} full admin access?` : `Remove admin access from ${u.name}?`)) return;
    try {
      await this.api.updateUser(u.id, { role });
      this.users.update((list) => list.map((x) => (x.id === u.id ? { ...x, role } : x)));
      this.toast.show(`${u.name} is now ${role === 'Admin' ? 'a staff admin' : 'a customer'}`);
    } catch (e) {
      this.toast.show(errorMessage(e), 'error');
    }
  }
}
