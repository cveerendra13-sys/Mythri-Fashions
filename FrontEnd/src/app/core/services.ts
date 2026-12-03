import { HttpClient } from '@angular/common/http';
import { DOCUMENT, Injectable, computed, effect, inject, signal } from '@angular/core';
import { CATEGORIES, PRODUCTS } from './catalog';
import { CartItem, CartLine, CategoryKey, Product } from './models';
import { loadJson, saveJson } from './storage';

/* ---------------------------------------------------------------- Toasts */
export type ToastType = 'success' | 'info' | 'error';
export interface Toast {
  id: number;
  message: string;
  type: ToastType;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextId = 1;
  readonly toasts = signal<Toast[]>([]);

  show(message: string, type: ToastType = 'success'): void {
    const id = this.nextId++;
    this.toasts.update((list) => [...list.slice(-2), { id, message, type }]);
    setTimeout(() => this.dismiss(id), 2800);
  }

  dismiss(id: number): void {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }
}

/* ----------------------------------------------------------- Scroll lock */
@Injectable({ providedIn: 'root' })
export class ScrollLockService {
  private readonly doc = inject(DOCUMENT);
  private readonly holders = new Set<string>();

  set(key: string, locked: boolean): void {
    if (locked) this.holders.add(key);
    else this.holders.delete(key);
    this.doc.body.classList.toggle('no-scroll', this.holders.size > 0);
  }
}

/* ----------------------------------------------------------------- Theme */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly doc = inject(DOCUMENT);
  readonly dark = signal<boolean>(
    loadJson<boolean | null>('mf-dark', null) ??
      (typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches),
  );

  constructor() {
    effect(() => {
      const dark = this.dark();
      this.doc.documentElement.dataset['theme'] = dark ? 'dark' : 'light';
      saveJson('mf-dark', dark);
    });
  }

  toggle(): void {
    this.dark.update((d) => !d);
  }
}

/* -------------------------------------------------------------- Products */
@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly http = inject(HttpClient);
  /** Starts with the built-in catalogue, then is replaced by live data from the API. */
  readonly all = signal<Product[]>(PRODUCTS);
  readonly loaded = signal(false);
  readonly categories = CATEGORIES;
  readonly maxPrice = computed(() => Math.max(1000, ...this.all().map((p) => p.price)));

  constructor() {
    this.refresh();
  }

  refresh(): void {
    this.http.get<Product[]>('/api/products').subscribe({
      next: (list) => {
        this.all.set(list);
        this.loaded.set(true);
      },
      error: () => this.loaded.set(true), // API offline → keep the built-in catalogue
    });
  }

  byId(id: number): Product | undefined {
    return this.all().find((p) => p.id === id);
  }

  categoryLabel(key: CategoryKey | string): string {
    return CATEGORIES.find((c) => c.key === key)?.label ?? key;
  }

  related(product: Product, count = 4): Product[] {
    return this.all()
      .filter((p) => p.category === product.category && p.id !== product.id)
      .slice(0, count);
  }

  matches(p: Product, query: string): boolean {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const hay = [
      p.name,
      p.category,
      this.categoryLabel(p.category),
      p.fabric,
      p.fabricType,
      p.description,
      ...p.occasions,
      ...p.colors.map((c) => c.name),
    ]
      .join(' ')
      .toLowerCase();
    // every word must match, so "red silk saree" works
    return q.split(/\s+/).every((w) => hay.includes(w.replace(/s$/, '')));
  }

  search(query: string): Product[] {
    if (!query.trim()) return [];
    return this.all().filter((p) => this.matches(p, query));
  }
}

export function discountPct(p: Product): number {
  return p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0;
}

/* ------------------------------------------------------------------ Cart */
export const FREE_SHIPPING_AT = 1999;
const COUPONS: Record<string, number> = { MYTHRI10: 0.1, FESTIVE20: 0.2 };

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly products = inject(ProductService);
  private readonly toast = inject(ToastService);

  readonly items = signal<CartItem[]>(loadJson<CartItem[]>('mf-cart', []));
  readonly drawerOpen = signal(false);
  readonly coupon = signal<string | null>(null);

  readonly lines = computed<CartLine[]>(() =>
    this.items()
      .map((i) => {
        const product = this.products.byId(i.productId);
        return product ? { ...i, product, lineTotal: product.price * i.qty } : null;
      })
      .filter((l): l is CartLine => l !== null),
  );
  readonly count = computed(() => this.items().reduce((n, i) => n + i.qty, 0));
  readonly subtotal = computed(() => this.lines().reduce((n, l) => n + l.lineTotal, 0));
  readonly savings = computed(() =>
    this.lines().reduce((n, l) => n + (l.product.mrp - l.product.price) * l.qty, 0),
  );
  readonly discount = computed(() => {
    const rate = this.coupon() ? (COUPONS[this.coupon()!] ?? 0) : 0;
    return Math.round(this.subtotal() * rate);
  });
  readonly shipping = computed(() =>
    this.subtotal() === 0 || this.subtotal() >= FREE_SHIPPING_AT ? 0 : 99,
  );
  readonly total = computed(() => this.subtotal() - this.discount() + this.shipping());
  readonly freeShippingProgress = computed(() =>
    Math.min(100, Math.round((this.subtotal() / FREE_SHIPPING_AT) * 100)),
  );

  constructor() {
    effect(() => saveJson('mf-cart', this.items()));
  }

  add(product: Product, size: string, color: string, qty = 1, openDrawer = true): void {
    this.items.update((items) => {
      const idx = items.findIndex(
        (i) => i.productId === product.id && i.size === size && i.color === color,
      );
      if (idx > -1) {
        return items.map((i, n) => (n === idx ? { ...i, qty: Math.min(10, i.qty + qty) } : i));
      }
      return [...items, { productId: product.id, size, color, qty }];
    });
    this.toast.show(`${product.name} added to your bag`);
    if (openDrawer) this.drawerOpen.set(true);
  }

  setQty(index: number, qty: number): void {
    if (qty < 1) return this.remove(index);
    this.items.update((items) =>
      items.map((i, n) => (n === index ? { ...i, qty: Math.min(10, qty) } : i)),
    );
  }

  remove(index: number): void {
    const line = this.lines()[index];
    this.items.update((items) => items.filter((_, n) => n !== index));
    if (line) this.toast.show(`${line.product.name} removed`, 'info');
  }

  clear(): void {
    this.items.set([]);
    this.coupon.set(null);
  }

  applyCoupon(code: string): boolean {
    const c = code.trim().toUpperCase();
    if (COUPONS[c] !== undefined) {
      this.coupon.set(c);
      this.toast.show(`Coupon ${c} applied!`);
      return true;
    }
    this.toast.show('Invalid coupon code', 'error');
    return false;
  }
}

/* -------------------------------------------------------------- Wishlist */
@Injectable({ providedIn: 'root' })
export class WishlistService {
  private readonly products = inject(ProductService);
  private readonly toast = inject(ToastService);

  readonly ids = signal<number[]>(loadJson<number[]>('mf-wishlist', []));
  readonly count = computed(() => this.ids().length);
  readonly products$ = computed(() =>
    this.ids()
      .map((id) => this.products.byId(id))
      .filter((p): p is Product => !!p),
  );

  constructor() {
    effect(() => saveJson('mf-wishlist', this.ids()));
  }

  has(id: number): boolean {
    return this.ids().includes(id);
  }

  toggle(p: Product): void {
    if (this.has(p.id)) {
      this.ids.update((ids) => ids.filter((i) => i !== p.id));
      this.toast.show('Removed from wishlist', 'info');
    } else {
      this.ids.update((ids) => [...ids, p.id]);
      this.toast.show('Saved to wishlist ♥');
    }
  }
}

/* ------------------------------------------------------------ Quick view */
@Injectable({ providedIn: 'root' })
export class QuickViewService {
  readonly product = signal<Product | null>(null);
  open(p: Product): void {
    this.product.set(p);
  }
  close(): void {
    this.product.set(null);
  }
}
