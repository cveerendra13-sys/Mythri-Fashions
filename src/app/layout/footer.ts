import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../shared/icon';
import { Logo } from '../shared/logo';

@Component({
  selector: 'app-footer',
  imports: [RouterLink, Icon, Logo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <footer class="footer">
      <div class="trust">
        <div class="container trust-grid">
          @for (t of trust; track t.title) {
            <div><app-icon [name]="t.icon" [size]="26" /><span><b>{{ t.title }}</b><small>{{ t.text }}</small></span></div>
          }
        </div>
      </div>

      <div class="container grid">
        <div class="brand">
          <a routerLink="/" aria-label="Mythri Fashions home"><app-logo variant="stacked" /></a>
          <p>Celebrating Indian women and the artisans who weave her story — sarees, bridal silks, lehengas and suits chosen with love since 2015.</p>
          <div class="social">
            @for (s of social; track s.icon) {
              <a href="#" [attr.aria-label]="s.label" (click)="$event.preventDefault()"><app-icon [name]="s.icon" [size]="18" /></a>
            }
          </div>
        </div>

        @for (col of columns; track col.title) {
          <details class="col" [open]="true">
            <summary>{{ col.title }} <app-icon name="chevron-down" [size]="16" /></summary>
            <ul>
              @for (l of col.links; track l.label) {
                <li><a [routerLink]="l.path" [queryParams]="l.query">{{ l.label }}</a></li>
              }
            </ul>
          </details>
        }

        <div class="col contact">
          <h4>Get in touch</h4>
          <p><app-icon name="pin" [size]="16" /> 12, MG Road, Bengaluru 560001</p>
          <p><app-icon name="phone" [size]="16" /> +91 98765 43210</p>
          <p><app-icon name="mail" [size]="16" /> hello&#64;mythrifashions.in</p>
          <p><app-icon name="clock" [size]="16" /> Mon–Sun · 10 AM – 9 PM</p>
        </div>
      </div>

      <div class="container bottom">
        <span>© {{ year }} Mythri Fashions. Crafted with ♥ in India.</span>
        <span class="pay">
          @for (m of payments; track m) { <span class="pay-chip">{{ m }}</span> }
        </span>
      </div>
    </footer>
  `,
  styles: `
    .footer { margin-top: 80px; color: #eadbe4; background: radial-gradient(circle at 15% 0%, var(--c-plum-700), var(--c-plum-900) 60%); }
    .trust { border-bottom: 1px solid rgb(224 180 92 / .2); }
    .trust-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; padding-top: 26px; padding-bottom: 26px; }
    .trust-grid > div { display: flex; align-items: center; gap: 12px; color: #e0b45c; }
    .trust-grid b { display: block; color: #fff; font-size: .92rem; }
    .trust-grid small { color: #c9b3c1; }
    .grid { display: grid; grid-template-columns: 1.5fr 1fr 1fr 1.2fr; gap: 40px; padding-top: 48px; }
    .brand { --logo-size: 46px; }
    .brand p { color: #c9b3c1; max-width: 320px; margin: 18px 0; }
    .social { display: flex; gap: 10px; }
    .social a {
      width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center;
      color: #e0b45c; border: 1px solid rgb(224 180 92 / .4);
      transition: transform .3s var(--ease), background .2s, color .2s;
    }
    .social a:hover { transform: translateY(-4px); background: #e0b45c; color: var(--c-plum-900); }
    summary, h4 {
      font-family: var(--font-brand); font-size: .85rem; font-weight: 600; text-transform: uppercase; color: #e0b45c;
      letter-spacing: .14em; margin: 0 0 16px; list-style: none; display: flex; justify-content: space-between; align-items: center;
    }
    summary::-webkit-details-marker { display: none; }
    summary app-icon { display: none; transition: transform .3s; }
    ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 10px; }
    ul a { color: #d9c7d2; transition: color .2s, padding .2s; }
    ul a:hover { color: #fbe3a1; padding-left: 6px; }
    .contact p { display: flex; gap: 10px; align-items: center; color: #d9c7d2; margin: 0 0 10px; }
    .contact app-icon { color: #e0b45c; }
    .bottom {
      display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap;
      border-top: 1px solid rgb(224 180 92 / .2); margin-top: 40px; padding: 20px 0 24px; color: #b9a1b0; font-size: .85rem;
    }
    .pay { display: flex; gap: 6px; flex-wrap: wrap; }
    .pay-chip { padding: 4px 10px; border-radius: 6px; background: rgb(255 255 255 / .06); border: 1px solid rgb(224 180 92 / .3); font-size: .72rem; font-weight: 600; color: #fbe3a1; }

    @media (max-width: 900px) {
      .grid { grid-template-columns: 1fr 1fr; }
      .brand { grid-column: 1 / -1; display: flex; flex-direction: column; align-items: center; text-align: center; }
      .trust-grid { grid-template-columns: 1fr 1fr; }
    }
    @media (max-width: 600px) {
      .footer { margin-top: 56px; }
      .trust-grid { gap: 14px; padding: 20px 16px; }
      .trust-grid > div { flex-direction: column; text-align: center; gap: 6px; }
      .grid { grid-template-columns: 1fr; gap: 0; padding-top: 32px; }
      .brand { margin-bottom: 20px; }
      .col { border-top: 1px solid rgb(224 180 92 / .2); padding: 14px 0; }
      summary { margin: 0; cursor: pointer; }
      summary app-icon { display: block; }
      details[open] summary app-icon { transform: rotate(180deg); }
      details[open] ul { margin-top: 14px; }
      .bottom { justify-content: center; text-align: center; }
    }
  `,
})
export class Footer {
  protected readonly year = new Date().getFullYear();
  protected readonly trust = [
    { icon: 'truck', title: 'Free Shipping', text: 'Across India above ₹1,999' },
    { icon: 'refresh', title: 'Easy Returns', text: '15-day exchange & returns' },
    { icon: 'shield', title: 'Silk Mark Assured', text: '100% genuine handlooms' },
    { icon: 'gift', title: 'Gift-ready Packing', text: 'Free on every order' },
  ];
  protected readonly social = [
    { icon: 'instagram', label: 'Instagram' },
    { icon: 'facebook', label: 'Facebook' },
    { icon: 'youtube', label: 'YouTube' },
    { icon: 'message', label: 'WhatsApp' },
  ];
  protected readonly payments = ['UPI', 'VISA', 'Mastercard', 'RuPay', 'COD'];
  protected readonly columns = [
    {
      title: 'Shop',
      links: [
        { label: 'Sarees', path: '/shop', query: { category: 'sarees' } },
        { label: 'Bridal Collection', path: '/shop', query: { category: 'bridal' } },
        { label: 'Lehengas', path: '/shop', query: { category: 'lehengas' } },
        { label: 'Suits & Anarkalis', path: '/shop', query: { category: 'suits' } },
        { label: 'Kurtis', path: '/shop', query: { category: 'kurtis' } },
      ],
    },
    {
      title: 'Information',
      links: [
        { label: 'Contact Us', path: '/contact', query: {} },
        { label: 'Track Order', path: '/contact', query: {} },
        { label: 'Returns & Exchange', path: '/contact', query: {} },
        { label: 'FAQs', path: '/contact', query: {} },
      ],
    },
  ];
}
