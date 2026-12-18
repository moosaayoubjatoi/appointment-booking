import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { ServerWake } from './core/server-wake';
import { AuthService } from './core/auth.service';
import { Logo } from './ui/logo';
import { ThemeToggle } from './ui/theme-toggle';

/** The page frame: shop sign with the scissors logo, navigation (depends on the role), page below. */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Logo, ThemeToggle],
  template: `
    <header class="sign">
      <div class="wrap sign-row">
        <a [routerLink]="auth.isAdmin() ? '/admin/bookings' : '/book'" class="brand" aria-label="QuickCut, home">
          <app-logo [size]="46" />
          <span class="brand-name">QuickCut</span>
        </a>
        <nav aria-label="Main">
          @if (!auth.isAdmin()) {
            <a routerLink="/book" routerLinkActive="on">Book</a>
          }
          @if (auth.isLoggedIn() && !auth.isAdmin()) {
            <a routerLink="/my-bookings" routerLinkActive="on">My bookings</a>
          }
          @if (auth.isAdmin()) {
            <a routerLink="/admin/bookings" routerLinkActive="on">Day schedule</a>
            <a routerLink="/admin/services" routerLinkActive="on">Price list</a>
            <a routerLink="/admin/hours" routerLinkActive="on">Opening hours</a>
          }
        </nav>
        <div class="who">
          <app-theme-toggle />
          @if (auth.user(); as u) {
            <span class="user-name">{{ u.fullName }}</span>
            <button class="link" type="button" (click)="auth.logout()">Log out</button>
          } @else {
            <a routerLink="/login" class="btn small">Log in</a>
          }
        </div>
      </div>
    </header>
    <div class="pole" aria-hidden="true"></div>
    @if (wake.waking()) {
      <div class="waking" role="status">
        <div class="wrap">
          <strong>The server is waking up.</strong>
          This demo runs on free hosting that sleeps when nobody visits; the first load can take up to a minute.
        </div>
      </div>
    }
    <main class="wrap page">
      <router-outlet />
    </main>
    <footer class="wrap foot">
      A portfolio project by Muhammad Moosa Jatoi, built with Spring Boot, Angular and PostgreSQL.
      <a href="https://github.com/moosaayoubjatoi/appointment-booking" target="_blank" rel="noopener">Source code on GitHub</a>
    </footer>
  `,
})
export class App {
  protected readonly auth = inject(AuthService);
  protected readonly wake = inject(ServerWake);
}
