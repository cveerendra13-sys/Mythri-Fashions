import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService, errorMessage } from '../../core/api';
import { ToastService } from '../../core/services';
import { Icon } from '../../shared/icon';
import { AuthShell } from './auth-shell';

const matchPasswords = (g: AbstractControl): ValidationErrors | null =>
  g.get('password')?.value === g.get('confirm')?.value ? null : { mismatch: true };

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink, Icon, AuthShell],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-auth-shell heading="Create your account" sub="Join the Mythri Circle — it takes less than a minute.">
      <form class="form-grid" [formGroup]="form" (ngSubmit)="submit()" novalidate>
        @if (error()) { <div class="form-error"><app-icon name="x" [size]="16" /> {{ error() }}</div> }

        <label class="form-field" [class.invalid]="bad('name')">
          <span>Full name</span>
          <input formControlName="name" autocomplete="name" placeholder="Your name" />
          @if (bad('name')) { <small class="error">Please enter your name</small> }
        </label>

        <div class="form-grid two">
          <label class="form-field" [class.invalid]="bad('email')">
            <span>Email address</span>
            <input type="email" formControlName="email" autocomplete="email" placeholder="you@example.com" />
            @if (bad('email')) { <small class="error">Enter a valid email</small> }
          </label>
          <label class="form-field" [class.invalid]="bad('phone')">
            <span>Mobile <small>(optional)</small></span>
            <input formControlName="phone" inputmode="tel" maxlength="10" autocomplete="tel" placeholder="10-digit number" />
            @if (bad('phone')) { <small class="error">Enter a valid 10-digit number</small> }
          </label>
        </div>

        <label class="form-field" [class.invalid]="bad('password')">
          <span>Password</span>
          <div class="input-icon">
            <input [type]="show() ? 'text' : 'password'" formControlName="password" autocomplete="new-password" placeholder="At least 8 characters" />
            <button type="button" (click)="show.set(!show())" aria-label="Show password"><app-icon [name]="show() ? 'eye-off' : 'eye'" [size]="18" /></button>
          </div>
          <div class="meter" [attr.data-level]="strength().level"><i></i><i></i><i></i><i></i></div>
          <small class="hint">{{ strength().label }}</small>
        </label>

        <label class="form-field" [class.invalid]="form.hasError('mismatch') && form.controls.confirm.touched">
          <span>Confirm password</span>
          <input [type]="show() ? 'text' : 'password'" formControlName="confirm" autocomplete="new-password" placeholder="Type it again" />
          @if (form.hasError('mismatch') && form.controls.confirm.touched) { <small class="error">Passwords don’t match</small> }
        </label>

        <button class="btn btn-primary btn-lg btn-block" type="submit" [disabled]="busy()">
          @if (busy()) { <span class="spinner"></span> Creating account… } @else { Create account <app-icon name="arrow-right" [size]="18" /> }
        </button>
        <p class="alt">Already have an account? <a routerLink="/login" [queryParams]="{ returnUrl: returnUrl() }">Sign in</a></p>
      </form>
    </app-auth-shell>
  `,
  styles: `
    .alt { text-align: center; color: var(--c-muted); margin: 6px 0 0; }
    .alt a { color: var(--c-primary); font-weight: 600; }
    .meter { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; margin-top: 4px; }
    .meter i { height: 4px; border-radius: 4px; background: var(--c-border); transition: background .3s; }
    .meter[data-level='1'] i:nth-child(-n + 1) { background: #e5484d; }
    .meter[data-level='2'] i:nth-child(-n + 2) { background: #f5a524; }
    .meter[data-level='3'] i:nth-child(-n + 3) { background: #8bc34a; }
    .meter[data-level='4'] i { background: var(--c-success); }
  `,
})
export default class Register {
  readonly returnUrl = input<string>();

  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  protected readonly show = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly form = this.fb.nonNullable.group(
    {
      name: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', Validators.pattern(/^[6-9]\d{9}$/)],
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirm: ['', Validators.required],
    },
    { validators: matchPasswords },
  );

  private readonly pw = toSignal(this.form.controls.password.valueChanges, { initialValue: '' });
  protected readonly strength = computed(() => {
    const v = this.pw();
    if (!v) return { level: 0, label: 'Use 8+ characters with a mix of letters, numbers & symbols' };
    let score = 0;
    if (v.length >= 8) score++;
    if (/[A-Z]/.test(v) && /[a-z]/.test(v)) score++;
    if (/\d/.test(v)) score++;
    if (/[^A-Za-z0-9]/.test(v) && v.length >= 10) score++;
    const labels = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'];
    return { level: Math.max(1, score), label: labels[score] };
  });

  protected bad(name: 'name' | 'email' | 'phone' | 'password'): boolean {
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
      const { name, email, phone, password } = this.form.getRawValue();
      await this.auth.register({ name, email, phone: phone || undefined, password });
      this.toast.show('Welcome to Mythri Fashions! 🎉');
      this.router.navigateByUrl(this.returnUrl() || '/account');
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
}
