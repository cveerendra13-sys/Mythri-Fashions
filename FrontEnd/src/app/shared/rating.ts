import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Icon } from './icon';

@Component({
  selector: 'app-rating',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="stars" [attr.aria-label]="value() + ' out of 5 stars'">
      @for (s of stars(); track $index) {
        <app-icon name="star" [size]="size()" [filled]="s" [class.off]="!s" />
      }
    </span>
    @if (count() !== null) {
      <span class="count">{{ value() }} ({{ count() }})</span>
    }
  `,
  styles: `
    :host { display: inline-flex; align-items: center; gap: 6px; font-size: 0.8rem; color: var(--c-muted); }
    .stars { display: inline-flex; gap: 1px; color: var(--c-accent); }
    .off { color: var(--c-border); }
  `,
})
export class Rating {
  readonly value = input.required<number>();
  readonly count = input<number | null>(null);
  readonly size = input(14);
  protected readonly stars = computed(() =>
    Array.from({ length: 5 }, (_, i) => i < Math.round(this.value())),
  );
}
