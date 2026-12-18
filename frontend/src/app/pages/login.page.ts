import { Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { AuthService } from '../core/auth.service';
import { errorMessage } from '../core/errors';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink],
  template: `
    <section class="narrow">
      <h1>Log in</h1>
      <form (ngSubmit)="submit()">
        <label>Email <input name="email" type="email" [(ngModel)]="email" required autocomplete="username"></label>
        <label>Password <input name="password" type="password" [(ngModel)]="password" required autocomplete="current-password"></label>
        @if (error()) { <p class="alert">{{ error() }}</p> }
        <button class="btn" [disabled]="busy()">{{ busy() ? 'Logging in…' : 'Log in' }}</button>
      </form>
      <p class="muted">No account yet? <a routerLink="/register" [queryParams]="{ returnUrl: returnUrl() }">Create one</a></p>
      <div class="demo">
        <strong>Trying the demo? Use one of these accounts:</strong>
        <button class="link" (click)="fill('demo@demo.local', 'demo12345')">Customer: demo&#64;demo.local, password demo12345</button>
        <button class="link" (click)="fill('admin@demo.local', 'admin12345')">Shop owner: admin&#64;demo.local, password admin12345</button>
      </div>
    </section>
  `,
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  /** Filled from the URL (?returnUrl=/book) by the router. */
  readonly returnUrl = input<string>();

  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly error = signal('');
  protected readonly busy = signal(false);

  fill(email: string, password: string): void {
    this.email.set(email);
    this.password.set(password);
  }

  submit(): void {
    this.busy.set(true);
    this.error.set('');
    this.auth.login(this.email(), this.password()).subscribe({
      next: res => this.router.navigateByUrl(this.returnUrl() || (res.user.role === 'ADMIN' ? '/admin/bookings' : '/book')),
      error: err => {
        this.error.set(errorMessage(err));
        this.busy.set(false);
      },
    });
  }
}
