import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { img } from '../../core/catalog';
import { ImgFallback } from '../../shared/directives';
import { Logo } from '../../shared/logo';

/** Split-screen layout shared by the sign-in and sign-up pages. */
@Component({
  selector: 'app-auth-shell',
  imports: [RouterLink, Logo, ImgFallback],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container shell">
      <aside class="art">
        <img [src]="image" alt="" appImgFallback />
        <div class="art-inner">
          <a routerLink="/"><app-logo variant="stacked" /></a>
          <p>{{ tagline() }}</p>
          <ul>
            <li>✦ Track orders &amp; easy returns</li>
            <li>✦ Save your wishlist across devices</li>
            <li>✦ Members-only festive offers</li>
          </ul>
        </div>
      </aside>
      <section class="card">
        <h1>{{ heading() }}</h1>
        <p class="sub">{{ sub() }}</p>
        <ng-content />
      </section>
    </div>
  `,
  styles: `
    .shell {
      display: grid; grid-template-columns: 1fr 1fr; margin-top: 32px; min-height: 620px;
      border-radius: 28px; overflow: hidden; background: var(--c-surface); box-shadow: var(--shadow-lg); padding: 0;
      max-width: 1100px;
    }
    .art { position: relative; color: #fff; isolation: isolate; }
    .art img { position: absolute; inset: 0; z-index: -2; object-position: center 20%; }
    .art::after { content: ''; position: absolute; inset: 0; z-index: -1; background: linear-gradient(160deg, rgb(58 11 47 / .75), rgb(36 6 29 / .95)); }
    .art-inner { height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 40px; --logo-size: 52px; }
    .art p { margin: 22px 0 18px; max-width: 320px; color: #eadbe4; }
    .art ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 8px; color: #fbe3a1; font-size: .9rem; }
    .card { padding: 48px 48px 40px; display: flex; flex-direction: column; justify-content: center; }
    h1 { margin: 0; font-family: var(--font-brand); font-weight: 600; font-size: 2rem; }
    .sub { margin: 6px 0 26px; color: var(--c-muted); }
    @media (max-width: 860px) {
      .shell { grid-template-columns: 1fr; margin-top: 0; border-radius: 0; box-shadow: none; min-height: 0; }
      .art { min-height: 200px; }
      .art-inner { padding: 28px; --logo-size: 34px; }
      .art p, .art ul { display: none; }
      .card { padding: 28px 18px; }
    }
  `,
})
export class AuthShell {
  readonly heading = input.required<string>();
  readonly sub = input('');
  readonly tagline = input('Celebrating Indian women and the artisans who weave her story.');
  protected readonly image = img('1618901185975-d59f7091bcfe', 900);
}
