import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../shared/icon';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container empty-state nf">
      <h1>404</h1>
      <h3>Oops! This page went out of style.</h3>
      <p>The page you’re looking for doesn’t exist or has been moved.</p>
      <a routerLink="/" class="btn btn-primary btn-lg"><app-icon name="home" [size]="18" /> Back to home</a>
    </div>
  `,
  styles: `
    .nf { min-height: 60vh; }
    h1 {
      font-size: clamp(6rem, 20vw, 10rem); margin: 0; line-height: 1;
      background: linear-gradient(135deg, var(--c-primary), var(--c-accent)); -webkit-background-clip: text; background-clip: text; color: transparent;
      animation: float 4s ease-in-out infinite;
    }
  `,
})
export default class NotFound {}
