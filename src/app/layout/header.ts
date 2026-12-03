import { CurrencyPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import {
  IsActiveMatchOptions,
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
} from '@angular/router';
import { BUDGETS, FABRICS, OCCASIONS, img, productImg } from '../core/catalog';
import {
  CartService,
  ProductService,
  ScrollLockService,
  ThemeService,
  WishlistService,
} from '../core/services';
import { AuthService } from '../core/api';
import { ImgFallback } from '../shared/directives';
import { Icon } from '../shared/icon';
import { Logo } from '../shared/logo';

interface NavLink {
  label: string;
  path: string;
  query?: Record<string, string>;
}

const EXACT: IsActiveMatchOptions = {
  paths: 'exact',
  queryParams: 'exact',
  fragment: 'ignored',
  matrixParams: 'ignored',
};

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive, CurrencyPipe, Icon, ImgFallback, Logo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:scroll)': 'onScroll()',
    '(document:keydown.escape)': 'closeAll()',
  },
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class Header {
  protected readonly cart = inject(CartService);
  protected readonly wishlist = inject(WishlistService);
  protected readonly theme = inject(ThemeService);
  protected readonly products = inject(ProductService);
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly lock = inject(ScrollLockService);

  protected readonly exact = EXACT;
  protected readonly img = img;
  protected readonly pimg = productImg;
  protected readonly occasions = OCCASIONS;
  protected readonly fabrics = FABRICS;
  protected readonly budgets = BUDGETS;

  protected readonly links: NavLink[] = [
    { label: 'Sarees', path: '/shop', query: { category: 'sarees' } },
    { label: 'Bridal', path: '/shop', query: { category: 'bridal' } },
    { label: 'Lehengas', path: '/shop', query: { category: 'lehengas' } },
    { label: 'Suits & Anarkalis', path: '/shop', query: { category: 'suits' } },
    { label: 'Kurtis', path: '/shop', query: { category: 'kurtis' } },
  ];

  protected readonly scrolled = signal(false);
  protected readonly menuOpen = signal(false);
  protected readonly megaOpen = signal(false);
  protected readonly searchOpen = signal(false);
  protected readonly query = signal('');
  protected readonly results = computed(() => this.products.search(this.query()).slice(0, 5));
  protected readonly bump = signal(false);
  protected readonly popular = ['Kanchipuram', 'Banarasi', 'Lehenga', 'Anarkali', 'Cotton saree', 'Kurti'];

  private readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');
  private megaTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    let first = true;
    effect(() => {
      this.cart.count();
      if (first) {
        first = false;
        return;
      }
      this.bump.set(true);
      setTimeout(() => this.bump.set(false), 450);
    });

    effect(() => this.lock.set('menu', this.menuOpen()));
    effect(() => {
      if (this.searchOpen()) setTimeout(() => this.searchInput()?.nativeElement.focus(), 60);
    });

    this.router.events.subscribe((e) => {
      if (e instanceof NavigationEnd) this.closeAll();
    });
  }

  protected onScroll(): void {
    this.scrolled.set(window.scrollY > 12);
  }

  protected openMega(): void {
    clearTimeout(this.megaTimer);
    this.megaOpen.set(true);
    this.searchOpen.set(false);
  }

  protected closeMega(): void {
    clearTimeout(this.megaTimer);
    this.megaTimer = setTimeout(() => this.megaOpen.set(false), 120);
  }

  protected toggleSearch(): void {
    this.searchOpen.update((v) => !v);
    this.menuOpen.set(false);
    this.megaOpen.set(false);
  }

  protected submitSearch(): void {
    const q = this.query().trim();
    if (!q) return;
    this.router.navigate(['/shop'], { queryParams: { q } });
  }

  protected searchFor(term: string): void {
    this.query.set(term);
    this.submitSearch();
  }

  protected closeAll(): void {
    this.menuOpen.set(false);
    this.searchOpen.set(false);
    this.megaOpen.set(false);
    this.query.set('');
  }
}
