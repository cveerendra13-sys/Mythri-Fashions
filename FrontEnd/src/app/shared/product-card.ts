import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { productImg } from '../core/catalog';
import { Product } from '../core/models';
import {
  ProductService,
  QuickViewService,
  WishlistService,
  discountPct,
} from '../core/services';
import { ImgFallback } from './directives';
import { Icon } from './icon';
import { Rating } from './rating';

@Component({
  selector: 'app-product-card',
  imports: [RouterLink, CurrencyPipe, Icon, Rating, ImgFallback],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.list]': 'layout() === "list"' },
  template: `
    @let p = product();
    <article class="card">
      <div class="media">
        <a [routerLink]="['/product', p.id]" [attr.aria-label]="p.name">
          <img [src]="image()" [alt]="p.name" loading="lazy" appImgFallback />
        </a>

        <div class="badges">
          @if (p.tags.includes('new')) { <span class="badge badge-new">New</span> }
          @if (off()) { <span class="badge badge-sale">-{{ off() }}%</span> }
          @if (p.tags.includes('bestseller')) { <span class="badge badge-best">Bestseller</span> }
          @if (p.stock === 0) { <span class="badge badge-out">Sold out</span> }
        </div>

        <div class="floating">
          <button
            class="fab"
            [class.active]="wished()"
            (click)="wishlist.toggle(p)"
            [attr.aria-label]="wished() ? 'Remove from wishlist' : 'Add to wishlist'"
            [attr.aria-pressed]="wished()"
          >
            <app-icon name="heart" [filled]="wished()" [size]="18" />
          </button>
          <button class="fab" (click)="quickView.open(p)" aria-label="Quick view">
            <app-icon name="eye" [size]="18" />
          </button>
        </div>

        <button class="quick-add" (click)="quickView.open(p)">
          <app-icon name="bag" [size]="16" /> Quick Add
        </button>
      </div>

      <div class="info">
        <span class="p-cat">{{ products.categoryLabel(p.category) }}</span>
        <a class="name" [routerLink]="['/product', p.id]">{{ p.name }}</a>
        <app-rating [value]="p.rating" [count]="p.reviews" [size]="12" />
        <div class="price-row">
          <span class="price">{{ p.price | currency: 'INR' : 'symbol' : '1.0-0' }}</span>
          @if (off()) {
            <span class="mrp">{{ p.mrp | currency: 'INR' : 'symbol' : '1.0-0' }}</span>
          }
        </div>
        <div class="swatches">
          @for (c of p.colors; track c.name) {
            <span class="swatch" [style.background]="c.hex" [title]="c.name"></span>
          }
        </div>
        @if (layout() === 'list') {
          <p class="desc">{{ p.description }}</p>
        }
      </div>
    </article>
  `,
  styles: `
    :host { display: block; }
    .card {
      position: relative; height: 100%; display: flex; flex-direction: column;
      background: var(--c-surface); border-radius: var(--radius); overflow: hidden;
      border: 1px solid var(--c-border);
      transition: transform .35s var(--ease), box-shadow .35s var(--ease), border-color .35s;
    }
    .card:hover { transform: translateY(-6px); box-shadow: var(--shadow-lg); border-color: transparent; }
    .media { position: relative; aspect-ratio: 3 / 4; overflow: hidden; }
    .media img { transition: transform .8s var(--ease); }
    .card:hover .media img { transform: scale(1.08); }

    .badges { position: absolute; top: 10px; left: 10px; display: flex; flex-direction: column; gap: 6px; pointer-events: none; }

    .floating {
      position: absolute; top: 10px; right: 10px; display: flex; flex-direction: column; gap: 8px;
    }
    .fab {
      width: 38px; height: 38px; border-radius: 50%; display: grid; place-items: center;
      background: color-mix(in srgb, var(--c-surface) 92%, transparent); color: var(--c-text);
      box-shadow: var(--shadow-sm); backdrop-filter: blur(6px);
      transform: translateX(56px); opacity: 0;
      transition: transform .35s var(--ease), opacity .35s, background .2s, color .2s;
    }
    .fab:nth-child(2) { transition-delay: .05s; }
    .card:hover .fab, .fab.active, .fab:focus-visible { transform: none; opacity: 1; }
    .fab:hover { background: var(--c-primary); color: #fff; }
    .fab.active { color: var(--c-primary); }
    .fab.active:hover { color: #fff; }
    .fab.active app-icon { animation: pop .4s var(--ease); }

    .quick-add {
      position: absolute; left: 12px; right: 12px; bottom: 12px;
      display: flex; align-items: center; justify-content: center; gap: 8px;
      padding: 11px; border-radius: 999px; font-weight: 600; font-size: .85rem;
      background: var(--c-text); color: var(--c-bg);
      transform: translateY(70px); transition: transform .35s var(--ease), background .2s;
    }
    .quick-add:hover { background: var(--c-primary); color: #fff; }
    .card:hover .quick-add, .quick-add:focus-visible { transform: none; }

    @media (hover: none) {
      .fab { transform: none; opacity: 1; }
      .quick-add { display: none; }
      .card:hover { transform: none; }
    }

    .info { padding: 14px 14px 16px; display: flex; flex-direction: column; gap: 6px; flex: 1; }
    .p-cat { font-size: .7rem; text-transform: uppercase; letter-spacing: .12em; color: var(--c-muted); }
    .name {
      font-weight: 600; line-height: 1.35; color: var(--c-text);
      display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
    }
    .name:hover { color: var(--c-primary); }
    .price-row { display: flex; align-items: baseline; gap: 8px; margin-top: auto; padding-top: 4px; }
    .price { font-weight: 700; font-size: 1.05rem; }
    .mrp { color: var(--c-muted); text-decoration: line-through; font-size: .85rem; }
    .swatches { display: flex; gap: 6px; }
    .swatch { width: 14px; height: 14px; border-radius: 50%; border: 1px solid var(--c-border); box-shadow: inset 0 0 0 2px var(--c-surface); }
    .desc { color: var(--c-muted); font-size: .9rem; margin: 4px 0 0; }

    :host(.list) .card { flex-direction: row; }
    :host(.list) .media { width: 38%; max-width: 260px; flex-shrink: 0; }
    :host(.list) .info { padding: 18px 20px; justify-content: center; }
    :host(.list) .name { font-size: 1.15rem; }

    @media (max-width: 480px) {
      .info { padding: 10px 10px 12px; gap: 4px; }
      .name { font-size: .9rem; }
      .price { font-size: .95rem; }
      .fab { width: 34px; height: 34px; }
    }
  `,
})
export class ProductCard {
  readonly product = input.required<Product>();
  readonly layout = input<'grid' | 'list'>('grid');

  protected readonly products = inject(ProductService);
  protected readonly wishlist = inject(WishlistService);
  protected readonly quickView = inject(QuickViewService);

  protected readonly image = computed(() => productImg(this.product(), 600));
  protected readonly off = computed(() => discountPct(this.product()));
  protected readonly wished = computed(() => this.wishlist.ids().includes(this.product().id));
}
