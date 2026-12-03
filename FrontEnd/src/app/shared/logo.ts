import { ChangeDetectionStrategy, Component, input } from '@angular/core';

let uid = 0;

/**
 * Mythri Fashions brand logo.
 *  - `inline`  : mark + wordmark side by side (header)
 *  - `stacked` : mark above wordmark, tagline and lotus (footer, hero, splash)
 *  - `mark`    : monogram only
 */
@Component({
  selector: 'app-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': '"logo " + variant()', role: 'img', 'aria-label': 'Mythri Fashions — Women’s Ethnic Wear' },
  template: `
    <svg class="mark" viewBox="0 0 120 112" aria-hidden="true">
      <defs>
        <linearGradient [attr.id]="gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#fbe3a1" />
          <stop offset=".45" stop-color="#e0b45c" />
          <stop offset="1" stop-color="#b98331" />
        </linearGradient>
        <linearGradient [attr.id]="petal" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#f7c7bf" />
          <stop offset="1" stop-color="#e38a96" />
        </linearGradient>
      </defs>

      <!-- leaves -->
      <g [attr.fill]="'url(#' + petal + ')'" [attr.stroke]="'url(#' + gold + ')'" stroke-width="1.2">
        <path transform="translate(64 30) rotate(-72) scale(.95)" d="M0 0C5-9 15-10 21-4C15 2 6 3 0 0Z" />
        <path transform="translate(74 19) rotate(-42)" d="M0 0C5-9 15-10 21-4C15 2 6 3 0 0Z" />
        <path transform="translate(84 26) rotate(-12) scale(.85)" d="M0 0C5-9 15-10 21-4C15 2 6 3 0 0Z" />
      </g>

      <g [attr.fill]="'url(#' + gold + ')'" [attr.stroke]="'url(#' + gold + ')'">
        <!-- monogram -->
        <text x="6" y="88" font-family="Cinzel, 'Playfair Display', Georgia, serif" font-size="76" font-weight="700" stroke="none">M</text>
        <!-- flowing hair -->
        <path stroke="none" d="M88 30C72 44 72 74 86 98C78 78 79 50 94 33Z" />
        <!-- face profile -->
        <path fill="none" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"
          d="M93 32C99 30 104 34 104 40L107 45L104 46.5C105 48.5 104 50 102 50.5C103 52.5 101.5 55 98 54.5C97 60 98 64 102 68" />
        <!-- ribbon swoosh -->
        <path fill="none" stroke-width="3" stroke-linecap="round" d="M6 98C24 84 44 104 62 96S96 84 114 98" />
        <path fill="none" stroke-width="1.2" stroke-linecap="round" opacity=".7" d="M18 104C34 96 48 108 64 102S92 94 104 102" />
      </g>
    </svg>

    @if (variant() !== 'mark') {
      <span class="words">
        <span class="name">Mythri</span>
        <span class="sub"><i></i>Fashions<i></i></span>
        @if (variant() === 'stacked') {
          <span class="tag">Women’s Ethnic Wear</span>
          <svg class="lotus" viewBox="0 0 60 30" aria-hidden="true">
            <g [attr.fill]="'url(#' + petal + ')'" [attr.stroke]="'url(#' + gold + ')'" stroke-width="1.3" stroke-linejoin="round">
              <path d="M30 28C26 20 20 14 13 12C15 20 22 26 30 28Z" />
              <path d="M30 28C34 20 40 14 47 12C45 20 38 26 30 28Z" />
            </g>
            <g fill="none" [attr.stroke]="'url(#' + gold + ')'" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">
              <path d="M30 2C37 10 37 20 30 28C23 20 23 10 30 2Z" />
              <path d="M30 28C22 22 14 18 4 18C11 25 20 28 30 28Z" />
              <path d="M30 28C38 22 46 18 56 18C49 25 40 28 30 28Z" />
            </g>
          </svg>
        }
      </span>
    }
  `,
  styles: `
    :host { display: inline-flex; align-items: center; gap: 10px; line-height: 1; color: #e0b45c; }
    .mark { width: var(--logo-size, 52px); height: auto; flex-shrink: 0; overflow: visible; filter: drop-shadow(0 2px 6px rgb(0 0 0 / .18)); }
    .words { display: flex; flex-direction: column; align-items: center; }
    .name, .sub, .tag {
      font-family: Cinzel, 'Playfair Display', Georgia, serif; text-transform: uppercase;
      background: linear-gradient(180deg, #fbe3a1, #e0b45c 55%, #b98331); -webkit-background-clip: text; background-clip: text; color: transparent;
    }
    .name { font-size: calc(var(--logo-size, 52px) * .5); font-weight: 700; letter-spacing: .08em; }
    .sub { display: flex; align-items: center; gap: 6px; margin-top: 3px; font-size: calc(var(--logo-size, 52px) * .2); font-weight: 600; letter-spacing: .32em; padding-left: .32em; }
    .sub i { width: 14px; height: 1px; background: #d9aa52; }

    :host(.stacked) { flex-direction: column; gap: 4px; text-align: center; }
    :host(.stacked) .mark { width: calc(var(--logo-size, 52px) * 1.6); }
    :host(.stacked) .name { font-size: calc(var(--logo-size, 52px) * .78); letter-spacing: .1em; }
    :host(.stacked) .sub { font-size: calc(var(--logo-size, 52px) * .26); }
    :host(.stacked) .sub i { width: 34px; }
    .tag { margin-top: 8px; font-size: calc(var(--logo-size, 52px) * .2); letter-spacing: .3em; font-weight: 600; }
    .lotus { width: calc(var(--logo-size, 52px) * .9); margin-top: 8px; }
  `,
})
export class Logo {
  readonly variant = input<'inline' | 'stacked' | 'mark'>('inline');
  protected readonly gold = `mf-gold-${++uid}`;
  protected readonly petal = `mf-petal-${uid}`;
}
