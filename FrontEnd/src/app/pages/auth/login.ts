import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService, errorMessage } from '../../core/api';
import { ToastService } from '../../core/services';
import { Icon } from '../../shared/icon';
import { AuthShell } from './auth-shell';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, Icon, AuthShell],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-auth-shell heading="Welcome back" sub="Sign in to track orders and check out faster.">
      <form class="form-grid" [formGroup]="form" (ngSubmit)="submit()" novalidate>
        @if (error()) { <div class="form-error"><app-icon name="x" [size]="16" /> {{ error() }}</div> }

        <label class="form-field" [class.invalid]="bad('email')">
          <span>Email address</span>
          <input type="email" formControlName="email" autocomplete="email" placeholder="you@example.com" />
          @if (bad('email')) { <small class="error">Enter a valid email address</small> }
        </label>

        <label class="form-field" [class.invalid]="bad('password')">
          <span>Password</span>
          <div class="input-icon">
            <input [type]="show() ? 'text' : 'password'" formControlName="password" autocomplete="current-password" placeholder="Your password" />
            <button type="button" (click)="show.set(!show())" [attr.aria-label]="show() ? 'Hide password' : 'Show password'"><app-icon [name]="show() ? 'eye-off' : 'eye'" [size]="18" /></button>
          </div>
          @if (bad('password')) { <small class="error">Enter your password</small> }
        </label>

        <button class="btn btn-primary btn-lg btn-block" type="submit" [disabled]="busy()">
          @if (busy()) { <span class="spinner"></span> Signing in… } @else { Sign in <app-icon name="arrow-right" [size]="18" /> }
        </button>

        <p class="alt">New to Mythri? <a routerLink="/register" [queryParams]="{ returnUrl: returnUrl() }">Create an account</a></p>
      </form>
    </app-auth-shell>
  `,
  styles: `
    .alt { text-align: center; color: var(--c-muted); margin: 6px 0 0; }
    .alt a { color: var(--c-primary); font-weight: 600; }
  `,
})
export default class Login {
  readonly returnUrl = input<string>();

  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  protected readonly show = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  protected bad(name: 'email' | 'password'): boolean {
    const c = this.form.controls[name];
    return c.invalid && c.touched;
  }

  protected async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.busy.set(true);
    this.error.set('');
    try {
      const { email, password } = this.form.getRawValue();
      const user = await this.auth.login(email, password);
      this.toast.show(`Welcome back, ${user.name.split(' ')[0]}!`);
      const target = this.returnUrl() || (user.role === 'Admin' ? '/admin' : '/account');
      this.router.navigateByUrl(target);
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
}
