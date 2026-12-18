import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { AuthService } from './core/auth.service';

/** The page frame: top bar with navigation (depends on the role) and the current page below. */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header class="topbar">
      <div class="wrap bar">
        <a routerLink="/book" class="brand"><span class="logo">B</span> Demo Barbershop</a>
        <nav>
          @if (!auth.isAdmin()) { <a routerLink="/book" routerLinkActive="on">Book</a> }
          @if (auth.isLoggedIn() && !auth.isAdmin()) {
            <a routerLink="/my-bookings" routerLinkActive="on">My bookings</a>
          }
          @if (auth.isAdmin()) {
            <a routerLink="/admin/bookings" routerLinkActive="on">Day schedule</a>
            <a routerLink="/admin/services" routerLinkActive="on">Services</a>
            <a routerLink="/admin/hours" routerLinkActive="on">Opening hours</a>
          }
        </nav>
        <div class="who">
          @if (auth.user(); as u) {
            <span class="muted">{{ u.fullName }}</span>
            <button class="link" (click)="auth.logout()">Log out</button>
          } @else {
            <a routerLink="/login" class="btn small">Log in</a>
          }
        </div>
      </div>
    </header>
    <main class="wrap">
      <router-outlet />
    </main>
    <footer class="wrap foot muted">
      Portfolio project by Muhammad Moosa Jatoi · Spring Boot + Angular + PostgreSQL ·
      <a href="https://github.com/moosaayoubjatoi/appointment-booking" target="_blank" rel="noopener">source code</a>
    </footer>
  `,
})
export class App {
  protected readonly auth = inject(AuthService);
}
