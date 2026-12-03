import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService, OrderApi, PaymentMethod, ShippingAddress, errorMessage } from '../core/api';
import { productImg } from '../core/catalog';
import { CartService, ProductService, ToastService } from '../core/services';
import { loadJson, saveJson } from '../core/storage';
import { ImgFallback } from '../shared/directives';
import { Icon } from '../shared/icon';

const STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Delhi', 'Goa', 'Gujarat', 'Haryana',
  'Himachal Pradesh', 'Jammu & Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana',
  'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
];

@Component({
  selector: 'app-checkout',
  imports: [ReactiveFormsModule, RouterLink, CurrencyPipe, Icon, ImgFallback],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page-hero">
      <div class="container">
        <nav class="crumbs"><a routerLink="/">Home</a> / <a routerLink="/cart">Bag</a> / <span>Checkout</span></nav>
        <h1>Secure Checkout</h1>
        <div class="steps">
          <span class="step done"><b>1</b> Bag</span><i></i>
          <span class="step done"><b>2</b> Address &amp; Payment</span><i></i>
          <span class="step"><b>3</b> Confirmed</span>
        </div>
      </div>
    </section>

    <div class="container">
      @if (!cart.lines().length) {
        <div class="empty-state">
          <div class="empty-icon"><app-icon name="bag" [size]="40" /></div>
          <h3>Your bag is empty</h3>
          <p>Add something you love before checking out.</p>
          <a routerLink="/shop" class="btn btn-primary btn-lg">Browse collections</a>
        </div>
      } @else {
        <form class="layout" [formGroup]="form" (ngSubmit)="place()" novalidate>
          <div class="left">
            <section class="panel">
              <h3><span class="num">1</span> Delivery address</h3>
              <div class="form-grid">
                <div class="form-grid two">
                  <label class="form-field" [class.invalid]="bad('name')">
                    <span>Full name</span>
                    <input formControlName="name" autocomplete="name" />
                    @if (bad('name')) { <small class="error">Please enter the receiver’s name</small> }
                  </label>
                  <label class="form-field" [class.invalid]="bad('phone')">
                    <span>Mobile number</span>
                    <input formControlName="phone" inputmode="tel" maxlength="10" autocomplete="tel" />
                    @if (bad('phone')) { <small class="error">Enter a valid 10-digit mobile number</small> }
                  </label>
                </div>
                <label class="form-field" [class.invalid]="bad('address')">
                  <span>House no., street, area</span>
                  <textarea formControlName="address" rows="2" autocomplete="street-address"></textarea>
                  @if (bad('address')) { <small class="error">Please enter your full address</small> }
                </label>
                <div class="form-grid three">
                  <label class="form-field" [class.invalid]="bad('city')">
                    <span>City</span>
                    <input formControlName="city" autocomplete="address-level2" />
                  </label>
                  <label class="form-field" [class.invalid]="bad('state')">
                    <span>State</span>
                    <select formControlName="state">
                      <option value="" disabled>Select</option>
                      @for (s of states; track s) { <option [value]="s">{{ s }}</option> }
                    </select>
                  </label>
                  <label class="form-field" [class.invalid]="bad('pincode')">
                    <span>Pincode</span>
                    <input formControlName="pincode" inputmode="numeric" maxlength="6" autocomplete="postal-code" />
                    @if (bad('pincode')) { <small class="error">6-digit pincode</small> }
                  </label>
                </div>
              </div>
            </section>

            <section class="panel">
              <h3><span class="num">2</span> Payment method</h3>
              <div class="pay">
                @for (m of methods; track m.key) {
                  <label class="pay-opt" [class.active]="payment() === m.key">
                    <input type="radio" name="pay" [checked]="payment() === m.key" (change)="payment.set(m.key)" />
                    <span class="pay-ic"><app-icon [name]="m.icon" [size]="22" /></span>
                    <span><b>{{ m.title }}</b><small>{{ m.text }}</small></span>
                    <span class="radio"></span>
                  </label>
                }
              </div>
              <label class="form-field notes">
                <span>Order notes <small>(optional)</small></span>
                <textarea formControlName="notes" rows="2" placeholder="E.g. blouse stitching request, delivery instructions"></textarea>
              </label>
            </section>
          </div>

          <aside class="panel summary">
            <h3>Order summary</h3>
            <ul class="items">
              @for (l of cart.lines(); track l.productId + l.size + l.color) {
                <li>
                  <span class="thumb"><img [src]="pimg(l.product, 160)" [alt]="l.product.name" appImgFallback /><i>{{ l.qty }}</i></span>
                  <span class="meta"><b>{{ l.product.name }}</b><small>{{ l.size }} · {{ l.color }}</small></span>
                  <b>{{ l.lineTotal | currency: 'INR' : 'symbol' : '1.0-0' }}</b>
                </li>
              }
            </ul>
            <dl>
              <div><dt>Subtotal</dt><dd>{{ cart.subtotal() | currency: 'INR' : 'symbol' : '1.0-0' }}</dd></div>
              @if (cart.discount()) {
                <div class="green"><dt>Coupon {{ cart.coupon() }}</dt><dd>-{{ cart.discount() | currency: 'INR' : 'symbol' : '1.0-0' }}</dd></div>
              }
              <div><dt>Shipping</dt><dd>{{ cart.shipping() ? (cart.shipping() | currency: 'INR' : 'symbol' : '1.0-0') : 'FREE' }}</dd></div>
              <div class="grand"><dt>Total to pay</dt><dd>{{ cart.total() | currency: 'INR' : 'symbol' : '1.0-0' }}</dd></div>
            </dl>
            @if (error()) { <div class="form-error"><app-icon name="x" [size]="16" /> {{ error() }}</div> }
            <button class="btn btn-primary btn-lg btn-block" type="submit" [disabled]="busy()">
              @if (busy()) { <span class="spinner"></span> Placing order… } @else { <app-icon name="shield" [size]="18" /> Place Order · {{ cart.total() | currency: 'INR' : 'symbol' : '1.0-0' }} }
            </button>
            <p class="secure">🔒 Your details are safe with us · Ordering as <b>{{ auth.user()?.email }}</b></p>
          </aside>
        </form>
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
    .layout { display: grid; grid-template-columns: 1fr 400px; gap: 28px; align-items: start; }
    .left { display: grid; gap: 20px; }
    .panel h3 { display: flex; align-items: center; gap: 10px; }
    .num { width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center; font-family: var(--font-body); font-size: .85rem; color: #fff; background: var(--c-primary); }
    .form-grid.three { grid-template-columns: 1fr 1fr 1fr; }
    .pay { display: grid; gap: 10px; }
    .pay-opt {
      display: flex; align-items: center; gap: 14px; padding: 14px 16px; border-radius: 14px; border: 1.5px solid var(--c-border); cursor: pointer;
      transition: border-color .2s, background .2s, transform .2s;
    }
    .pay-opt:hover { border-color: var(--c-primary); }
    .pay-opt.active { border-color: var(--c-primary); background: var(--c-primary-50); }
    .pay-opt input { position: absolute; opacity: 0; }
    .pay-opt small { display: block; color: var(--c-muted); }
    .pay-opt > span:nth-of-type(2) { flex: 1; }
    .pay-ic { width: 44px; height: 44px; border-radius: 12px; display: grid; place-items: center; background: var(--c-surface-2); color: var(--c-primary); }
    .radio { width: 20px; height: 20px; border-radius: 50%; border: 2px solid var(--c-border); transition: all .2s; }
    .pay-opt.active .radio { border: 6px solid var(--c-primary); }
    .notes { margin-top: 16px; }
    .summary { position: sticky; top: calc(var(--header-h) + 16px); display: grid; gap: 14px; }
    .summary h3 { margin: 0; }
    .items { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; max-height: 300px; overflow: auto; }
    .items li { display: flex; align-items: center; gap: 12px; }
    .thumb { position: relative; width: 56px; height: 70px; border-radius: 10px; overflow: visible; flex-shrink: 0; }
    .thumb img { border-radius: 10px; }
    .thumb i { position: absolute; top: -6px; right: -6px; min-width: 20px; height: 20px; border-radius: 999px; display: grid; place-items: center; background: var(--c-primary); color: #fff; font-style: normal; font-size: .7rem; font-weight: 700; }
    .meta { flex: 1; min-width: 0; }
    .meta b { display: block; font-size: .9rem; line-height: 1.3; }
    .meta small { color: var(--c-muted); }
    dl { margin: 0; display: grid; gap: 10px; padding-top: 12px; border-top: 1px dashed var(--c-border); }
    dl div { display: flex; justify-content: space-between; }
    dt { color: var(--c-muted); }
    dd { margin: 0; font-weight: 600; }
    .green dt, .green dd { color: var(--c-success); }
    .grand { padding-top: 10px; border-top: 1px dashed var(--c-border); font-size: 1.15rem; }
    .grand dt { color: var(--c-text); font-weight: 700; }
    .secure { margin: 0; text-align: center; font-size: .78rem; color: var(--c-muted); }
    @media (max-width: 960px) { .layout { grid-template-columns: 1fr; } .summary { position: static; } }
    @media (max-width: 600px) { .form-grid.three { grid-template-columns: 1fr 1fr; } .form-grid.three label:first-child { grid-column: 1 / -1; } .panel { padding: 18px; } }
  `,
})
export default class Checkout {
  protected readonly cart = inject(CartService);
  protected readonly auth = inject(AuthService);
  private readonly orders = inject(OrderApi);
  private readonly products = inject(ProductService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  protected readonly pimg = productImg;
  protected readonly states = STATES;
  protected readonly methods: { key: PaymentMethod; icon: string; title: string; text: string }[] = [
    { key: 'COD', icon: 'truck', title: 'Cash on Delivery', text: 'Pay in cash when your order arrives' },
    { key: 'UPI', icon: 'phone', title: 'UPI on Delivery', text: 'Scan & pay with GPay, PhonePe or Paytm at your door' },
  ];
  protected readonly payment = signal<PaymentMethod>('COD');
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  private readonly saved = loadJson<ShippingAddress | null>('mf-address', null);
  protected readonly form = this.fb.nonNullable.group({
    name: [this.saved?.name ?? this.auth.user()?.name ?? '', [Validators.required, Validators.minLength(2)]],
    phone: [this.saved?.phone ?? this.auth.user()?.phone ?? '', [Validators.required, Validators.pattern(/^[6-9]\d{9}$/)]],
    address: [this.saved?.address ?? '', [Validators.required, Validators.minLength(5)]],
    city: [this.saved?.city ?? '', Validators.required],
    state: [this.saved?.state ?? '', Validators.required],
    pincode: [this.saved?.pincode ?? '', [Validators.required, Validators.pattern(/^[1-9]\d{5}$/)]],
    notes: [''],
  });

  protected bad(name: 'name' | 'phone' | 'address' | 'city' | 'state' | 'pincode'): boolean {
    const c = this.form.controls[name];
    return c.invalid && c.touched;
  }

  protected async place(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toast.show('Please complete your delivery address', 'error');
      return;
    }
    this.busy.set(true);
    this.error.set('');
    const { notes, ...shipping } = this.form.getRawValue();
    try {
      const order = await this.orders.place({
        items: this.cart.items().map(({ productId, size, color, qty }) => ({ productId, size, color, qty })),
        shipping,
        paymentMethod: this.payment(),
        coupon: this.cart.coupon(),
        notes: notes || null,
      });
      saveJson('mf-address', shipping);
      this.cart.clear();
      this.products.refresh(); // stock changed
      this.router.navigate(['/orders', order.orderNumber], { queryParams: { placed: 1 } });
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
}
