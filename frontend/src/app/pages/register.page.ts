import { Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { AuthService } from '../core/auth.service';
import { errorMessage } from '../core/errors';

@Component({
  selector: 'app-register',
  imports: [FormsModule, RouterLink],
  template: `
    <section class="card narrow">
      <h1>Create account</h1>
      <form (ngSubmit)="submit()">
        <label>Full name <input name="fullName" [(ngModel)]="fullName" required maxlength="100" autocomplete="name"></label>
        <label>Email <input name="email" type="email" [(ngModel)]="email" required autocomplete="email"></label>
        <label>Password <small class="muted">(at least 8 characters)</small>
          <input name="password" type="password" [(ngModel)]="password" required minlength="8" autocomplete="new-password">
        </label>
        @if (error()) { <p class="alert">{{ error() }}</p> }
        <button class="btn" [disabled]="busy()">{{ busy() ? 'Creating…' : 'Create account' }}</button>
      </form>
      <p class="muted">Already registered? <a routerLink="/login" [queryParams]="{ returnUrl: returnUrl() }">Log in</a></p>
    </section>
  `,
})
export class RegisterPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly returnUrl = input<string>();

  protected readonly fullName = signal('');
  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly error = signal('');
  protected readonly busy = signal(false);

  submit(): void {
    this.busy.set(true);
    this.error.set('');
    this.auth.register(this.fullName(), this.email(), this.password()).subscribe({
      next: () => this.router.navigateByUrl(this.returnUrl() || '/book'),
      error: err => {
        this.error.set(errorMessage(err));
        this.busy.set(false);
      },
    });
  }
}
