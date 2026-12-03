import { CurrencyPipe, DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { img, productImg } from '../../core/catalog';
import {
  CartService,
  ProductService,
  ToastService,
  WishlistService,
  discountPct,
} from '../../core/services';
import { ImgFallback, Reveal } from '../../shared/directives';
import { Icon } from '../../shared/icon';
import { ProductCard } from '../../shared/product-card';
import { Rating } from '../../shared/rating';

@Component({
  selector: 'app-product',
  imports: [RouterLink, CurrencyPipe, DatePipe, Icon, Rating, ProductCard, Reveal, ImgFallback],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './product.html',
  styleUrl: './product.css',
})
export default class ProductPage {
  /** Bound from the `:id` route param. */
  readonly id = input.required<string>();

  protected readonly products = inject(ProductService);
  protected readonly wishlist = inject(WishlistService);
  private readonly cart = inject(CartService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly product = computed(() => this.products.byId(Number(this.id())));
  protected readonly related = computed(() => {
    const p = this.product();
    return p ? this.products.related(p) : [];
  });
  protected readonly off = computed(() => (this.product() ? discountPct(this.product()!) : 0));
  protected readonly wished = computed(() => this.wishlist.ids().includes(Number(this.id())));

  /** Different framings of the same photo used as gallery views. */
  protected readonly views = computed(() => {
    const p = this.product();
    if (!p) return [];
    return [
      productImg(p, 1000),
      img(p.image, 1000, '&crop=focalpoint&fp-x=0.5&fp-y=0.3&fp-z=1.6'),
      img(p.image, 1000, '&crop=focalpoint&fp-x=0.5&fp-y=0.7&fp-z=1.8'),
    ];
  });
  protected readonly activeView = linkedSignal(() => (this.product(), 0));
  protected readonly zoom = signal(false);
  protected readonly origin = signal('50% 50%');

  protected readonly color = linkedSignal(() => this.product()?.colors[0]?.name ?? '');
  protected readonly size = linkedSignal(() => {
    const p = this.product();
    return p && p.sizes.length === 1 ? p.sizes[0] : '';
  });
  protected readonly qty = linkedSignal(() => (this.product(), 1));
  protected readonly sizeError = signal(false);
  protected readonly openPanel = signal<string | null>('details');
  protected readonly showGuide = signal(false);

  protected readonly pincode = signal('');
  protected readonly delivery = signal<Date | null>(null);
  protected readonly pinError = signal(false);

  protected move(e: MouseEvent): void {
    const el = e.currentTarget as HTMLElement;
    const r = el.getBoundingClientRect();
    this.origin.set(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`);
  }

  protected toggle(panel: string): void {
    this.openPanel.update((p) => (p === panel ? null : panel));
  }

  protected add(buyNow = false): void {
    const p = this.product();
    if (!p) return;
    if (p.stock === 0) {
      this.toast.show('Sorry, this item is out of stock', 'error');
      return;
    }
    if (!this.size()) {
      this.sizeError.set(true);
      document.getElementById('size-picker')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => this.sizeError.set(false), 1800);
      return;
    }
    this.cart.add(p, this.size(), this.color(), this.qty(), !buyNow);
    if (buyNow) this.router.navigateByUrl('/cart');
  }

  protected checkPin(): void {
    if (!/^[1-9]\d{5}$/.test(this.pincode())) {
      this.pinError.set(true);
      this.delivery.set(null);
      return;
    }
    this.pinError.set(false);
    const d = new Date();
    d.setDate(d.getDate() + 3 + (Number(this.pincode()[0]) % 3));
    this.delivery.set(d);
  }

  protected async share(): Promise<void> {
    const p = this.product();
    if (!p) return;
    const data = { title: p.name, text: `Check out ${p.name} at Mythri Fashions`, url: location.href };
    try {
      if (navigator.share) await navigator.share(data);
      else {
        await navigator.clipboard.writeText(location.href);
        this.toast.show('Link copied to clipboard', 'info');
      }
    } catch {
      /* user cancelled */
    }
  }
}
