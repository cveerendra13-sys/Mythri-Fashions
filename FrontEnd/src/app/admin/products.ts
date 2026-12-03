import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { AdminApi, ProductUpsert, errorMessage } from '../core/api';
import { CATEGORIES, FABRICS, OCCASIONS, productImg } from '../core/catalog';
import { Product, ProductColor } from '../core/models';
import { ProductService, ScrollLockService, ToastService } from '../core/services';
import { ImgFallback } from '../shared/directives';
import { Icon } from '../shared/icon';

const SIZE_OPTIONS = ['Free Size', 'XS', 'S', 'M', 'L', 'XL', 'XXL'];
const TAG_OPTIONS = ['new', 'bestseller', 'sale'];

const blank = (): ProductUpsert => ({
  name: '', category: 'sarees', occasions: [], fabricType: 'Silk', price: 0, mrp: 0, image: '', crop: null,
  colors: [{ name: '', hex: '#6b1a57' }], sizes: ['Free Size'], tags: ['new'], description: '', fabric: '', stock: 10, isActive: true,
});

@Component({
  selector: 'app-admin-products',
  imports: [CurrencyPipe, Icon, ImgFallback],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'close()' },
  template: `
    <div class="adm-head">
      <div>
        <h1>Products</h1>
        <p>{{ items().length }} products · {{ activeCount() }} live on the store</p>
      </div>
      <button class="btn btn-primary" (click)="openNew()"><app-icon name="plus" [size]="18" /> Add product</button>
    </div>

    <div class="adm-toolbar">
      <label class="adm-search"><app-icon name="search" [size]="16" /><input #q placeholder="Search products…" (input)="query.set(q.value)" /></label>
      <div class="chips">
        <button class="chip" [class.active]="cat() === ''" (click)="cat.set('')">All</button>
        @for (c of categories; track c.key) {
          <button class="chip" [class.active]="cat() === c.key" (click)="cat.set(c.key)">{{ c.label }}</button>
        }
      </div>
    </div>

    <section class="adm-card">
      <div class="adm-table-wrap">
        <table class="adm-table">
          <thead>
            <tr><th>Product</th><th>Fabric</th><th class="num">Price</th><th class="num">Stock</th><th>Live</th><th></th></tr>
          </thead>
          <tbody>
            @for (p of filtered(); track p.id) {
              <tr [class.inactive]="!p.isActive">
                <td>
                  <div class="adm-prod">
                    <span class="adm-thumb"><img [src]="pimg(p, 120)" [alt]="p.name" appImgFallback /></span>
                    <span><b>{{ p.name }}</b><span class="muted">#{{ p.id }} · {{ products.categoryLabel(p.category) }}</span></span>
                  </div>
                </td>
                <td>{{ p.fabricType }}</td>
                <td class="num"><b>{{ p.price | currency: 'INR' : 'symbol' : '1.0-0' }}</b><div class="muted"><s>{{ p.mrp | currency: 'INR' : 'symbol' : '1.0-0' }}</s></div></td>
                <td class="num">
                  <span class="stock" [class.low]="(p.stock ?? 0) > 0 && (p.stock ?? 0) <= 5" [class.out]="(p.stock ?? 0) === 0">{{ p.stock }}</span>
                </td>
                <td>
                  <label class="toggle" [title]="p.isActive ? 'Visible on store' : 'Hidden'">
                    <input type="checkbox" [checked]="p.isActive" (change)="toggleActive(p)" />
                    <span class="track"></span>
                  </label>
                </td>
                <td class="num">
                  <button class="icon-action" (click)="openEdit(p)" aria-label="Edit"><app-icon name="edit" [size]="17" /></button>
                  <button class="icon-action danger" (click)="remove(p)" aria-label="Delete"><app-icon name="trash" [size]="17" /></button>
                </td>
              </tr>
            } @empty {
              <tr><td colspan="6" class="adm-empty">{{ loading() ? 'Loading…' : 'No products match your search.' }}</td></tr>
            }
          </tbody>
        </table>
      </div>
    </section>

    <!-- Editor drawer -->
    @if (editing(); as d) {
      <div class="overlay open" (click)="close()"></div>
      <aside class="adm-drawer" role="dialog" aria-modal="true">
        <header class="adm-drawer-head">
          <h2>{{ editId() ? 'Edit product' : 'New product' }}</h2>
          <button class="icon-action" (click)="close()" aria-label="Close"><app-icon name="x" /></button>
        </header>

        <div class="adm-drawer-body form-grid">
          @if (formError()) { <div class="form-error">{{ formError() }}</div> }

          <!-- Image -->
          <div class="img-row">
            <div class="preview" [class.empty]="!d.image">
              @if (d.image) { <img [src]="pimg(d, 300)" alt="Preview" appImgFallback /> } @else { <app-icon name="sparkles" [size]="28" /> }
            </div>
            <div class="form-grid img-fields">
              <label class="btn btn-outline btn-sm upload">
                @if (uploading()) { <span class="spinner dark"></span> Uploading… } @else { <app-icon name="arrow-up" [size]="16" /> Upload photo }
                <input type="file" accept="image/jpeg,image/png,image/webp" (change)="upload($event)" hidden />
              </label>
              <label class="form-field">
                <span>…or image URL / Unsplash id</span>
                <input [value]="d.image" (input)="set('image', $any($event.target).value)" placeholder="https://… or /uploads/…" />
              </label>
            </div>
          </div>

          <label class="form-field">
            <span>Product name *</span>
            <input [value]="d.name" (input)="set('name', $any($event.target).value)" placeholder="e.g. Kanchipuram Silk Saree" />
          </label>

          <div class="form-grid two">
            <label class="form-field">
              <span>Category *</span>
              <select [value]="d.category" (change)="set('category', $any($event.target).value)">
                @for (c of categories; track c.key) { <option [value]="c.key" [selected]="d.category === c.key">{{ c.label }}</option> }
              </select>
            </label>
            <label class="form-field">
              <span>Fabric type *</span>
              <select (change)="set('fabricType', $any($event.target).value)">
                @for (f of fabrics; track f) { <option [value]="f" [selected]="d.fabricType === f">{{ f }}</option> }
              </select>
            </label>
          </div>

          <div class="form-grid three">
            <label class="form-field">
              <span>Selling price ₹ *</span>
              <input type="number" min="1" [value]="d.price || ''" (input)="set('price', +$any($event.target).value)" />
            </label>
            <label class="form-field">
              <span>MRP ₹</span>
              <input type="number" min="1" [value]="d.mrp || ''" (input)="set('mrp', +$any($event.target).value)" />
            </label>
            <label class="form-field">
              <span>Stock</span>
              <input type="number" min="0" [value]="d.stock" (input)="set('stock', +$any($event.target).value)" />
            </label>
          </div>
          @if (d.mrp > d.price && d.price > 0) {
            <small class="hint">Customers see <b>{{ discount() }}% off</b></small>
          }

          <div class="form-field">
            <span>Occasions</span>
            <div class="chips">
              @for (o of occasions; track o.key) {
                <button type="button" class="chip" [class.active]="d.occasions.includes(o.key)" (click)="toggleIn('occasions', o.key)">{{ o.label }}</button>
              }
            </div>
          </div>

          <div class="form-field">
            <span>Sizes</span>
            <div class="chips">
              @for (s of sizeOptions; track s) {
                <button type="button" class="chip" [class.active]="d.sizes.includes(s)" (click)="toggleIn('sizes', s)">{{ s }}</button>
              }
            </div>
          </div>

          <div class="form-field">
            <span>Colours</span>
            @for (c of d.colors; track $index; let i = $index) {
              <div class="color-row">
                <input type="color" [value]="c.hex" (input)="setColor(i, 'hex', $any($event.target).value)" aria-label="Colour" />
                <input [value]="c.name" (input)="setColor(i, 'name', $any($event.target).value)" placeholder="Colour name, e.g. Maroon" />
                <button type="button" class="icon-action danger" (click)="removeColor(i)" aria-label="Remove colour"><app-icon name="x" [size]="16" /></button>
              </div>
            }
            <button type="button" class="btn btn-ghost btn-sm add-color" (click)="addColor()"><app-icon name="plus" [size]="16" /> Add colour</button>
          </div>

          <div class="form-field">
            <span>Badges</span>
            <div class="chips">
              @for (t of tagOptions; track t) {
                <button type="button" class="chip" [class.active]="d.tags.includes(t)" (click)="toggleIn('tags', t)">{{ t }}</button>
              }
            </div>
          </div>

          <label class="form-field">
            <span>Fabric &amp; details</span>
            <input [value]="d.fabric" (input)="set('fabric', $any($event.target).value)" placeholder="e.g. Pure silk with zari border, blouse piece included" />
          </label>
          <label class="form-field">
            <span>Description</span>
            <textarea rows="4" [value]="d.description" (input)="set('description', $any($event.target).value)"></textarea>
          </label>

          <label class="toggle">
            <input type="checkbox" [checked]="d.isActive" (change)="set('isActive', !d.isActive)" />
            <span class="track"></span> Visible on the store
          </label>
        </div>

        <footer class="adm-drawer-foot">
          <button class="btn btn-ghost" (click)="close()">Cancel</button>
          <button class="btn btn-primary" (click)="save()" [disabled]="saving()">
            @if (saving()) { <span class="spinner"></span> Saving… } @else { <app-icon name="check" [size]="18" /> Save product }
          </button>
        </footer>
      </aside>
    }
  `,
  styles: `
    .chips { display: flex; flex-wrap: wrap; gap: 6px; }
    tr.inactive td { opacity: .55; }
    tr.inactive td:nth-last-child(-n + 2) { opacity: 1; }
    s { font-size: .78rem; }
    .img-row { display: grid; grid-template-columns: 120px 1fr; gap: 16px; align-items: center; }
    .preview { aspect-ratio: 3 / 4; border-radius: 12px; overflow: hidden; background: var(--c-surface-2); display: grid; place-items: center; color: var(--c-muted); border: 2px dashed var(--c-border); }
    .preview:not(.empty) { border-style: solid; }
    .upload { cursor: pointer; justify-self: start; }
    .spinner.dark { border-color: var(--c-border); border-top-color: var(--c-primary); }
    .form-grid.three { grid-template-columns: 1fr 1fr 1fr; }
    .color-row { display: grid; grid-template-columns: 44px 1fr 34px; gap: 8px; align-items: center; }
    .color-row input[type='color'] { padding: 2px; height: 44px; border-radius: 10px; cursor: pointer; }
    .add-color { justify-self: start; }
    .chip { text-transform: capitalize; }
    @media (max-width: 520px) { .form-grid.three { grid-template-columns: 1fr 1fr; } .img-row { grid-template-columns: 90px 1fr; } }
  `,
})
export default class AdminProducts {
  private readonly api = inject(AdminApi);
  private readonly toast = inject(ToastService);
  private readonly lock = inject(ScrollLockService);
  protected readonly products = inject(ProductService);

  protected readonly pimg = productImg;
  protected readonly categories = CATEGORIES;
  protected readonly fabrics = FABRICS;
  protected readonly occasions = OCCASIONS;
  protected readonly sizeOptions = SIZE_OPTIONS;
  protected readonly tagOptions = TAG_OPTIONS;

  protected readonly items = signal<Product[]>([]);
  protected readonly loading = signal(true);
  protected readonly query = signal('');
  protected readonly cat = signal('');
  protected readonly activeCount = computed(() => this.items().filter((p) => p.isActive).length);
  protected readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    return this.items().filter(
      (p) => (!this.cat() || p.category === this.cat()) && (!q || p.name.toLowerCase().includes(q) || String(p.id) === q),
    );
  });

  protected readonly editing = signal<ProductUpsert | null>(null);
  protected readonly editId = signal<number | null>(null);
  protected readonly saving = signal(false);
  protected readonly uploading = signal(false);
  protected readonly formError = signal('');
  protected readonly discount = computed(() => {
    const d = this.editing();
    return d && d.mrp > d.price ? Math.round(((d.mrp - d.price) / d.mrp) * 100) : 0;
  });

  constructor() {
    this.load();
    effect(() => this.lock.set('product-editor', !!this.editing()));
  }

  private load(): void {
    this.api
      .products()
      .then((list) => this.items.set(list))
      .catch((e) => this.toast.show(errorMessage(e), 'error'))
      .finally(() => this.loading.set(false));
  }

  protected openNew(): void {
    this.formError.set('');
    this.editId.set(null);
    this.editing.set(blank());
  }

  protected openEdit(p: Product): void {
    this.formError.set('');
    this.editId.set(p.id);
    this.editing.set({
      name: p.name, category: p.category, occasions: [...p.occasions], fabricType: p.fabricType, price: p.price, mrp: p.mrp,
      image: p.image, crop: p.crop ?? null, colors: p.colors.map((c) => ({ ...c })), sizes: [...p.sizes], tags: [...p.tags],
      description: p.description, fabric: p.fabric, stock: p.stock ?? 0, isActive: p.isActive ?? true,
    });
  }

  protected close(): void {
    this.editing.set(null);
  }

  protected set<K extends keyof ProductUpsert>(key: K, value: ProductUpsert[K]): void {
    this.editing.update((d) => (d ? { ...d, [key]: value, ...(key === 'image' ? { crop: null } : {}) } : d));
  }

  protected toggleIn(key: 'occasions' | 'sizes' | 'tags', value: string): void {
    this.editing.update((d) => {
      if (!d) return d;
      const list = d[key] as string[];
      return { ...d, [key]: list.includes(value) ? list.filter((v) => v !== value) : [...list, value] };
    });
  }

  protected setColor(i: number, field: keyof ProductColor, value: string): void {
    this.editing.update((d) => (d ? { ...d, colors: d.colors.map((c, n) => (n === i ? { ...c, [field]: value } : c)) } : d));
  }
  protected addColor(): void {
    this.editing.update((d) => (d ? { ...d, colors: [...d.colors, { name: '', hex: '#c99a3b' }] } : d));
  }
  protected removeColor(i: number): void {
    this.editing.update((d) => (d ? { ...d, colors: d.colors.filter((_, n) => n !== i) } : d));
  }

  protected async upload(ev: Event): Promise<void> {
    const file = (ev.target as HTMLInputElement).files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      this.toast.show('Image must be under 5 MB', 'error');
      return;
    }
    this.uploading.set(true);
    try {
      const { url } = await this.api.upload(file);
      this.set('image', url);
      this.toast.show('Photo uploaded');
    } catch (e) {
      this.toast.show(errorMessage(e), 'error');
    } finally {
      this.uploading.set(false);
    }
  }

  protected async save(): Promise<void> {
    const d = this.editing();
    if (!d) return;
    const colors = d.colors.filter((c) => c.name.trim());
    if (d.name.trim().length < 2) return this.formError.set('Please enter a product name.');
    if (!d.image.trim()) return this.formError.set('Please upload a photo or enter an image URL.');
    if (!(d.price > 0)) return this.formError.set('Please enter a selling price.');
    if (!d.sizes.length) return this.formError.set('Choose at least one size.');
    if (!colors.length) return this.formError.set('Add at least one colour with a name.');

    const payload: ProductUpsert = { ...d, colors, mrp: d.mrp > 0 ? d.mrp : d.price };
    this.saving.set(true);
    this.formError.set('');
    try {
      const id = this.editId();
      const saved = id ? await this.api.updateProduct(id, payload) : await this.api.createProduct(payload);
      this.items.update((list) => (id ? list.map((p) => (p.id === id ? saved : p)) : [saved, ...list]));
      this.products.refresh();
      this.toast.show(id ? 'Product updated' : 'Product added to the store');
      this.close();
    } catch (e) {
      this.formError.set(errorMessage(e));
    } finally {
      this.saving.set(false);
    }
  }

  protected async toggleActive(p: Product): Promise<void> {
    try {
      const saved = await this.api.updateProduct(p.id, { ...p, crop: p.crop ?? null, stock: p.stock ?? 0, isActive: !p.isActive });
      this.items.update((list) => list.map((x) => (x.id === p.id ? saved : x)));
      this.products.refresh();
      this.toast.show(saved.isActive ? 'Product is now live' : 'Product hidden from store', 'info');
    } catch (e) {
      this.toast.show(errorMessage(e), 'error');
    }
  }

  protected async remove(p: Product): Promise<void> {
    if (!confirm(`Delete “${p.name}”? If it has been ordered before, it will be hidden instead.`)) return;
    try {
      await this.api.deleteProduct(p.id);
      this.load();
      this.products.refresh();
      this.toast.show('Product removed', 'info');
    } catch (e) {
      this.toast.show(errorMessage(e), 'error');
    }
  }
}
