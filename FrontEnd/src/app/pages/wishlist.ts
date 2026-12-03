import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { WishlistService } from '../core/services';
import { Icon } from '../shared/icon';
import { ProductCard } from '../shared/product-card';

@Component({
  selector: 'app-wishlist',
  imports: [RouterLink, Icon, ProductCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page-hero">
      <div class="container">
        <nav class="crumbs"><a routerLink="/">Home</a> / <span>Wishlist</span></nav>
        <h1>My Wishlist</h1>
        <p>{{ wishlist.count() }} saved {{ wishlist.count() === 1 ? 'item' : 'items' }}</p>
      </div>
    </section>
    <div class="container">
      @if (wishlist.products$().length) {
        <div class="product-grid">
          @for (p of wishlist.products$(); track p.id) {
            <app-product-card [product]="p" class="fade-in" />
          }
        </div>
      } @else {
        <div class="empty-state">
          <div class="empty-icon"><app-icon name="heart" [size]="40" /></div>
          <h3>Your wishlist is empty</h3>
          <p>Tap the ♥ on any product to save it here for later.</p>
          <a routerLink="/shop" class="btn btn-primary btn-lg">Discover styles <app-icon name="arrow-right" [size]="18" /></a>
        </div>
      }
    </div>
  `,
})
export default class Wishlist {
  protected readonly wishlist = inject(WishlistService);
}
