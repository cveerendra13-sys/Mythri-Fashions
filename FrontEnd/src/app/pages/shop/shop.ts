import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FABRICS, OCCASIONS } from '../../core/catalog';
import { CategoryKey, Product } from '../../core/models';
import { ProductService, ScrollLockService, discountPct } from '../../core/services';
import { Icon } from '../../shared/icon';
import { ProductCard } from '../../shared/product-card';

type Sort = 'featured' | 'price-asc' | 'price-desc' | 'rating' | 'discount' | 'newest';
type ListSignal = { update: (fn: (v: string[]) => string[]) => void };

@Component({
  selector: 'app-shop',
  imports: [RouterLink, CurrencyPipe, Icon, ProductCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'sheetOpen.set(false)' },
  templateUrl: './shop.html',
  styleUrl: './shop.css',
})
export default class Shop {
  /** Bound from query params: ?category= &occasion= &fabric= &max= &q= */
  readonly category = input<string>();
  readonly occasion = input<string>();
  readonly fabric = input<string>();
  readonly max = input<string>();
  readonly q = input<string>();

  protected readonly products = inject(ProductService);
  private readonly lock = inject(ScrollLockService);

  protected readonly occasionList = OCCASIONS;
  protected readonly fabricList = FABRICS;
  protected readonly allSizes = ['Free Size', 'XS', 'S', 'M', 'L', 'XL', 'XXL'];
  protected readonly sorts: { key: Sort; label: string }[] = [
    { key: 'featured', label: 'Featured' },
    { key: 'newest', label: 'New arrivals' },
    { key: 'price-asc', label: 'Price: Low to High' },
    { key: 'price-desc', label: 'Price: High to Low' },
    { key: 'rating', label: 'Top rated' },
    { key: 'discount', label: 'Biggest discount' },
  ];
  protected readonly priceCap = computed(() => Math.ceil(this.products.maxPrice() / 1000) * 1000);

  protected readonly cats = linkedSignal<string[]>(() => (this.category() ? [this.category()!] : []));
  protected readonly occs = linkedSignal<string[]>(() => (this.occasion() ? [this.occasion()!] : []));
  protected readonly fabs = linkedSignal<string[]>(() => (this.fabric() ? [this.fabric()!] : []));
  protected readonly maxPrice = linkedSignal(() => {
    const m = Number(this.max());
    return m > 0 ? Math.min(m, this.priceCap()) : this.priceCap();
  });
  protected readonly query = linkedSignal(() => this.q() ?? '');
  protected readonly sizes = signal<string[]>([]);
  protected readonly minRating = signal(0);
  protected readonly onSale = signal(false);
  protected readonly sort = signal<Sort>('featured');
  protected readonly view = signal<'grid' | 'list'>('grid');
  protected readonly sheetOpen = signal(false);

  protected readonly title = computed(() => {
    if (this.query()) return `Results for “${this.query()}”`;
    const c = this.cats();
    if (c.length === 1) return this.products.categoryLabel(c[0]);
    const o = this.occs();
    if (o.length === 1) return `${this.occasionList.find((x) => x.key === o[0])?.label} Collection`;
    if (this.fabs().length === 1) return `${this.fabs()[0]} Collection`;
    return 'All Collections';
  });

  protected readonly results = computed<Product[]>(() => {
    const cats = this.cats();
    const occs = this.occs();
    const fabs = this.fabs();
    const sizes = this.sizes();
    let list = this.products.all().filter(
      (p) =>
        (!cats.length || cats.includes(p.category)) &&
        (!occs.length || p.occasions.some((o) => occs.includes(o))) &&
        (!fabs.length || fabs.includes(p.fabricType)) &&
        p.price <= this.maxPrice() &&
        p.rating >= this.minRating() &&
        (!this.onSale() || p.mrp > p.price) &&
        (!sizes.length || p.sizes.some((s) => sizes.includes(s))) &&
        this.products.matches(p, this.query()),
    );
    switch (this.sort()) {
      case 'price-asc': list = [...list].sort((a, b) => a.price - b.price); break;
      case 'price-desc': list = [...list].sort((a, b) => b.price - a.price); break;
      case 'rating': list = [...list].sort((a, b) => b.rating - a.rating); break;
      case 'discount': list = [...list].sort((a, b) => discountPct(b) - discountPct(a)); break;
      case 'newest': list = [...list].sort((a, b) => Number(b.tags.includes('new')) - Number(a.tags.includes('new')) || b.id - a.id); break;
    }
    return list;
  });

  protected readonly countFor = (key: CategoryKey) =>
    this.products.all().filter((p) => p.category === key).length;

  protected readonly chips = computed(() => {
    const chips: { label: string; clear: () => void }[] = [];
    if (this.query()) chips.push({ label: `“${this.query()}”`, clear: () => this.query.set('') });
    for (const c of this.cats())
      chips.push({ label: this.products.categoryLabel(c), clear: () => this.toggle(this.cats, c) });
    for (const o of this.occs())
      chips.push({ label: this.occasionList.find((x) => x.key === o)?.label ?? o, clear: () => this.toggle(this.occs, o) });
    for (const f of this.fabs()) chips.push({ label: f, clear: () => this.toggle(this.fabs, f) });
    for (const s of this.sizes()) chips.push({ label: `Size ${s}`, clear: () => this.toggle(this.sizes, s) });
    if (this.maxPrice() < this.priceCap())
      chips.push({ label: `Under ₹${this.maxPrice().toLocaleString('en-IN')}`, clear: () => this.maxPrice.set(this.priceCap()) });
    if (this.minRating()) chips.push({ label: `${this.minRating()}★ & up`, clear: () => this.minRating.set(0) });
    if (this.onSale()) chips.push({ label: 'On sale', clear: () => this.onSale.set(false) });
    return chips;
  });

  constructor() {
    effect(() => this.lock.set('filters', this.sheetOpen()));
  }

  protected toggle(sig: ListSignal, value: string): void {
    sig.update((list) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]));
  }

  protected pricePct(): number {
    return (this.maxPrice() / this.priceCap()) * 100;
  }

  protected clearAll(): void {
    this.cats.set([]);
    this.occs.set([]);
    this.fabs.set([]);
    this.query.set('');
    this.sizes.set([]);
    this.maxPrice.set(this.priceCap());
    this.minRating.set(0);
    this.onSale.set(false);
  }
}
