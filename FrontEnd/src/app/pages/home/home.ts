import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
  BUDGETS,
  CATEGORIES,
  HERO_SLIDES,
  INSTAGRAM,
  OCCASIONS,
  TESTIMONIALS,
  img,
  productImg,
} from '../../core/catalog';
import { ProductTag } from '../../core/models';
import { ProductService, ToastService } from '../../core/services';
import { ImgFallback, Reveal } from '../../shared/directives';
import { Icon } from '../../shared/icon';
import { Logo } from '../../shared/logo';
import { ProductCard } from '../../shared/product-card';
import { Rating } from '../../shared/rating';

type Tab = 'all' | ProductTag;

@Component({
  selector: 'app-home',
  imports: [RouterLink, CurrencyPipe, Icon, Logo, ProductCard, Rating, Reveal, ImgFallback],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export default class Home {
  private readonly products = inject(ProductService);
  private readonly toast = inject(ToastService);
  protected readonly img = img;
  protected readonly pimg = productImg;

  /* Hero slider */
  protected readonly slides = HERO_SLIDES;
  protected readonly active = signal(0);
  protected readonly paused = signal(false);
  private pointerX: number | null = null;
  protected readonly usps = [
    { icon: 'sparkles', label: 'Handwoven silks' },
    { icon: 'gift', label: 'Intricate zari work' },
    { icon: 'shield', label: 'Silk Mark assured' },
    { icon: 'truck', label: 'Free shipping ₹1,999+' },
  ];

  /* Sections */
  protected readonly categories = CATEGORIES;
  protected readonly occasions = OCCASIONS;
  protected readonly budgets = BUDGETS;
  protected readonly instagram = INSTAGRAM;
  protected readonly testimonials = TESTIMONIALS;

  protected readonly tabs: { key: Tab; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'new', label: 'New Arrivals' },
    { key: 'bestseller', label: 'Bestsellers' },
    { key: 'sale', label: 'On Sale' },
  ];
  protected readonly tab = signal<Tab>('all');
  protected readonly trending = computed(() => {
    const t = this.tab();
    const list = this.products.all();
    return (t === 'all' ? list.filter((p) => p.rating >= 4.6) : list.filter((p) => p.tags.includes(t))).slice(0, 8);
  });
  protected readonly bridal = computed(() =>
    this.products.all().filter((p) => p.category === 'bridal' || p.category === 'lehengas').slice(0, 4),
  );

  /* Countdown — sale ends 3 days from today */
  private readonly saleEnd = (() => {
    const d = new Date();
    d.setHours(23, 59, 59, 0);
    d.setDate(d.getDate() + 3);
    return d.getTime();
  })();
  protected readonly now = signal(Date.now());
  protected readonly countdown = computed(() => {
    const s = Math.floor(Math.max(0, this.saleEnd - this.now()) / 1000);
    return [
      { label: 'Days', value: Math.floor(s / 86400) },
      { label: 'Hours', value: Math.floor((s % 86400) / 3600) },
      { label: 'Mins', value: Math.floor((s % 3600) / 60) },
      { label: 'Secs', value: s % 60 },
    ];
  });

  private readonly track = viewChild<ElementRef<HTMLElement>>('track');

  /* Newsletter */
  protected readonly email = signal('');
  protected readonly emailError = signal('');
  protected readonly subscribed = signal(false);

  constructor() {
    const slideTimer = setInterval(() => {
      if (!this.paused() && !document.hidden) this.next();
    }, 6000);
    const clock = setInterval(() => this.now.set(Date.now()), 1000);
    inject(DestroyRef).onDestroy(() => {
      clearInterval(slideTimer);
      clearInterval(clock);
    });
  }

  protected go(i: number): void {
    const n = this.slides.length;
    this.active.set((i + n) % n);
  }
  protected next(): void {
    this.go(this.active() + 1);
  }
  protected prev(): void {
    this.go(this.active() - 1);
  }
  protected pointerDown(e: PointerEvent): void {
    this.pointerX = e.clientX;
  }
  protected pointerUp(e: PointerEvent): void {
    if (this.pointerX === null) return;
    const dx = e.clientX - this.pointerX;
    if (Math.abs(dx) > 50) {
      if (dx < 0) this.next();
      else this.prev();
    }
    this.pointerX = null;
  }

  protected scrollReviews(dir: 1 | -1): void {
    const el = this.track()?.nativeElement;
    if (el) el.scrollBy({ left: dir * (el.clientWidth * 0.8), behavior: 'smooth' });
  }

  protected pad(n: number): string {
    return n.toString().padStart(2, '0');
  }

  protected subscribe(): void {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(this.email().trim())) {
      this.emailError.set('Please enter a valid email address');
      return;
    }
    this.emailError.set('');
    this.subscribed.set(true);
    this.toast.show('Welcome to the Mythri family! 🎉');
  }
}
