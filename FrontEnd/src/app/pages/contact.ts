import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ToastService } from '../core/services';
import { Reveal } from '../shared/directives';
import { Icon } from '../shared/icon';

@Component({
  selector: 'app-contact',
  imports: [ReactiveFormsModule, RouterLink, Icon, Reveal],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page-hero">
      <div class="container">
        <nav class="crumbs"><a routerLink="/">Home</a> / <span>Contact</span></nav>
        <h1>We’d love to hear from you</h1>
        <p>Questions about an order, sizing or a custom request? Our team replies within 24 hours.</p>
      </div>
    </section>

    <div class="container">
      <div class="cards">
        @for (c of contacts; track c.title; let i = $index) {
          <a class="c-card" [href]="c.href" [appReveal]="i * 80">
            <span class="c-icon"><app-icon [name]="c.icon" [size]="22" /></span>
            <b>{{ c.title }}</b>
            <small>{{ c.text }}</small>
          </a>
        }
      </div>

      <div class="layout">
        <form class="form" [formGroup]="form" (ngSubmit)="submit()" novalidate appReveal>
          <h2>Send us a message</h2>
          <div class="grid2">
            <label class="field" [class.invalid]="bad('name')">
              <input formControlName="name" placeholder=" " autocomplete="name" />
              <span>Full name</span>
              @if (bad('name')) { <small>Please enter your name</small> }
            </label>
            <label class="field" [class.invalid]="bad('phone')">
              <input formControlName="phone" placeholder=" " inputmode="tel" autocomplete="tel" />
              <span>Phone (optional)</span>
              @if (bad('phone')) { <small>Enter a valid 10-digit number</small> }
            </label>
          </div>
          <label class="field" [class.invalid]="bad('email')">
            <input formControlName="email" type="email" placeholder=" " autocomplete="email" />
            <span>Email address</span>
            @if (bad('email')) { <small>Please enter a valid email</small> }
          </label>
          <div class="topics">
            @for (t of topics; track t) {
              <button type="button" class="chip" [class.active]="form.controls.topic.value === t" (click)="form.controls.topic.setValue(t)">{{ t }}</button>
            }
          </div>
          <label class="field" [class.invalid]="bad('message')">
            <textarea formControlName="message" rows="5" placeholder=" "></textarea>
            <span>Your message</span>
            @if (bad('message')) { <small>Message should be at least 10 characters</small> }
          </label>
          <button class="btn btn-primary btn-lg" type="submit" [disabled]="sending()">
            @if (sending()) { <span class="spinner"></span> Sending… } @else { Send message <app-icon name="arrow-right" [size]="18" /> }
          </button>
        </form>

        <div class="side" [appReveal]="120">
          <div class="store">
            <h3>Visit our store</h3>
            <p><app-icon name="pin" [size]="18" /> 12, MG Road, Bengaluru, Karnataka 560001</p>
            <p><app-icon name="clock" [size]="18" /> Mon – Sun · 10:00 AM – 9:00 PM</p>
            <div class="map"><app-icon name="pin" [size]="34" /><span>Mythri Fashions</span></div>
          </div>

          <div class="faq">
            <h3>FAQs</h3>
            @for (f of faqs; track f.q; let i = $index) {
              <details [open]="i === 0">
                <summary>{{ f.q }} <app-icon name="chevron-down" [size]="18" /></summary>
                <p>{{ f.a }}</p>
              </details>
            }
          </div>
        </div>
      </div>
    </div>
  `,
  styles: `
    .cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 40px; }
    .c-card {
      display: flex; flex-direction: column; align-items: center; text-align: center; gap: 6px; padding: 26px 18px;
      border-radius: var(--radius); background: var(--c-surface); border: 1px solid var(--c-border); color: var(--c-text);
      transition: transform .3s var(--ease), box-shadow .3s, border-color .3s;
    }
    .c-card:hover { transform: translateY(-6px); box-shadow: var(--shadow-md); border-color: var(--c-primary); }
    .c-card small { color: var(--c-muted); }
    .c-icon { width: 54px; height: 54px; border-radius: 16px; display: grid; place-items: center; background: var(--c-primary-50); color: var(--c-primary); margin-bottom: 6px; transition: transform .4s var(--ease); }
    .c-card:hover .c-icon { transform: rotate(-10deg) scale(1.1); }

    .layout { display: grid; grid-template-columns: 1.3fr 1fr; gap: 32px; align-items: start; }
    .form { padding: 32px; border-radius: 20px; background: var(--c-surface); border: 1px solid var(--c-border); display: grid; gap: 16px; }
    .form h2 { margin: 0 0 4px; font-size: 1.6rem; }
    .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .field { position: relative; display: block; }
    .field input, .field textarea {
      width: 100%; padding: 22px 14px 8px; border-radius: 12px; border: 1.5px solid var(--c-border); background: var(--c-bg);
      font: inherit; color: var(--c-text); outline: none; resize: vertical; transition: border-color .2s, box-shadow .2s;
    }
    .field span { position: absolute; left: 15px; top: 15px; color: var(--c-muted); pointer-events: none; transition: all .2s var(--ease); }
    .field input:focus, .field textarea:focus { border-color: var(--c-primary); box-shadow: 0 0 0 4px var(--c-primary-50); }
    .field input:focus + span, .field input:not(:placeholder-shown) + span,
    .field textarea:focus + span, .field textarea:not(:placeholder-shown) + span { top: 6px; font-size: .72rem; color: var(--c-primary); font-weight: 600; }
    .field.invalid input, .field.invalid textarea { border-color: var(--c-danger); animation: shake .4s; }
    .field small { display: block; color: var(--c-danger); margin-top: 4px; font-size: .78rem; }
    .topics { display: flex; flex-wrap: wrap; gap: 8px; }
    .spinner { width: 18px; height: 18px; border-radius: 50%; border: 2px solid rgb(255 255 255 / .4); border-top-color: #fff; animation: spin .7s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }

    .side { display: grid; gap: 20px; }
    .store, .faq { padding: 26px; border-radius: 20px; background: var(--c-surface); border: 1px solid var(--c-border); }
    h3 { margin: 0 0 14px; font-size: 1.25rem; }
    .store p { display: flex; gap: 10px; color: var(--c-muted); margin: 0 0 10px; }
    .store app-icon { color: var(--c-primary); }
    .map {
      height: 160px; margin-top: 14px; border-radius: 14px; display: grid; place-content: center; justify-items: center; gap: 4px;
      color: var(--c-primary); font-weight: 600; font-size: .85rem;
      background:
        linear-gradient(90deg, var(--c-border) 1px, transparent 1px) 0 0 / 28px 28px,
        linear-gradient(var(--c-border) 1px, transparent 1px) 0 0 / 28px 28px, var(--c-surface-2);
    }
    .map app-icon { animation: float 2.5s ease-in-out infinite; }
    details { border-bottom: 1px solid var(--c-border); }
    details:last-child { border-bottom: 0; }
    summary { list-style: none; cursor: pointer; display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 14px 0; font-weight: 600; }
    summary::-webkit-details-marker { display: none; }
    summary:hover { color: var(--c-primary); }
    summary app-icon { transition: transform .3s var(--ease); flex-shrink: 0; }
    details[open] summary app-icon { transform: rotate(180deg); color: var(--c-primary); }
    details p { margin: 0 0 14px; color: var(--c-muted); animation: fadeUp .3s var(--ease); }

    @media (max-width: 900px) { .layout { grid-template-columns: 1fr; } }
    @media (max-width: 600px) {
      .cards { grid-template-columns: 1fr; gap: 10px; }
      .c-card { flex-direction: row; text-align: left; padding: 14px; gap: 14px; }
      .c-card .c-icon { margin: 0; }
      .c-card b { flex: 1; }
      .form { padding: 20px; }
      .grid2 { grid-template-columns: 1fr; }
    }
  `,
})
export default class Contact {
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);
  protected readonly sending = signal(false);

  protected readonly contacts = [
    { icon: 'phone', title: 'Call us', text: '+91 98765 43210', href: 'tel:+919876543210' },
    { icon: 'mail', title: 'Email', text: 'hello@mythrifashions.in', href: 'mailto:hello@mythrifashions.in' },
    { icon: 'message', title: 'WhatsApp', text: 'Chat with a stylist', href: 'https://wa.me/919876543210' },
  ];
  protected readonly topics = ['Order status', 'Returns', 'Sizing help', 'Bulk / custom order', 'Other'];
  protected readonly faqs = [
    { q: 'How long does delivery take?', a: 'Orders are dispatched within 24 hours and usually arrive in 3–5 working days across India.' },
    { q: 'What is your return policy?', a: 'We offer easy 15-day returns and exchanges with free doorstep pickup on unused items with tags.' },
    { q: 'Do you offer Cash on Delivery?', a: 'Yes! COD is available on all orders up to ₹15,000.' },
    { q: 'Can I get a saree blouse stitched?', a: 'Absolutely. Choose a design and share your measurements — stitching takes an extra 5–7 days.' },
  ];

  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.pattern(/^[6-9]\d{9}$/)]],
    topic: ['Order status'],
    message: ['', [Validators.required, Validators.minLength(10)]],
  });

  protected bad(name: 'name' | 'email' | 'phone' | 'message'): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || c.dirty);
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toast.show('Please fix the highlighted fields', 'error');
      return;
    }
    this.sending.set(true);
    setTimeout(() => {
      this.sending.set(false);
      this.toast.show(`Thanks ${this.form.controls.name.value}! We'll get back to you soon.`);
      this.form.reset();
    }, 1200);
  }
}
