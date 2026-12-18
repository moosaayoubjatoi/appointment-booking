import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ApiService } from '../core/api.service';
import { timeOf } from '../core/dates';
import { errorMessage } from '../core/errors';
import { Booking } from '../core/models';

/** The customer's appointments, shown like the little appointment cards a barbershop hands out. */
@Component({
  selector: 'app-my-bookings',
  imports: [CurrencyPipe, RouterLink],
  template: `
    <h1>My bookings</h1>
    @if (error()) { <p class="alert" role="alert">{{ error() }}</p> }

    <h2>Coming up</h2>
    <ul class="appts">
      @for (b of upcoming(); track b.id) {
        <li class="appt">
          <div class="date"><strong>{{ day(b.start) }}</strong><span>{{ month(b.start) }}</span></div>
          <div class="what">
            <strong>{{ b.serviceName }}, {{ timeOf(b.start) }}–{{ timeOf(b.end) }}</strong>
            <span class="muted">{{ weekday(b.start) }}, {{ b.price | currency: 'EUR' }}</span>
          </div>
          <div class="actions">
            @if (!b.cancellable) {
              <span class="tag">Starts within 2 hours. Call the shop to cancel.</span>
            } @else if (confirming() === b.id) {
              <button class="btn small danger" type="button" (click)="cancel(b)">Cancel booking</button>
              <button class="link" type="button" (click)="confirming.set(null)">Keep it</button>
            } @else {
              <button class="btn small ghost" type="button" (click)="confirming.set(b.id)">Cancel…</button>
            }
          </div>
        </li>
      } @empty {
        <li class="muted">Nothing booked yet. <a routerLink="/book">Book a chair</a>.</li>
      }
    </ul>

    @if (past().length) {
      <h2>Earlier and cancelled</h2>
      <ul class="appts">
        @for (b of past(); track b.id) {
          <li class="appt past" [class.cancelled]="b.status === 'CANCELLED'">
            <div class="date"><strong>{{ day(b.start) }}</strong><span>{{ month(b.start) }}</span></div>
            <div class="what">
              <strong>{{ b.serviceName }}, {{ timeOf(b.start) }}</strong>
              <span class="muted">{{ weekday(b.start) }}</span>
            </div>
            <span class="tag" [class.red]="b.status === 'CANCELLED'">{{ b.status === 'CANCELLED' ? 'Cancelled' : 'Done' }}</span>
          </li>
        }
      </ul>
    }
  `,
})
export class MyBookingsPage implements OnInit {
  private readonly api = inject(ApiService);

  private readonly bookings = signal<Booking[]>([]);
  protected readonly error = signal('');
  /** Id of the booking whose cancel button asks for a second click. */
  protected readonly confirming = signal<number | null>(null);

  /** The backend sends newest first; upcoming are shown soonest first. */
  protected readonly upcoming = computed(() =>
    this.bookings().filter(b => b.status === 'BOOKED' && new Date(b.end) > new Date()).reverse());
  protected readonly past = computed(() =>
    this.bookings().filter(b => b.status === 'CANCELLED' || new Date(b.end) <= new Date()));

  protected readonly timeOf = timeOf;

  ngOnInit(): void {
    this.load();
  }

  day(s: string): number {
    return Number(s.slice(8, 10));
  }

  month(s: string): string {
    return this.asDate(s).toLocaleDateString('en-GB', { month: 'short' });
  }

  weekday(s: string): string {
    return this.asDate(s).toLocaleDateString('en-GB', { weekday: 'long' });
  }

  load(): void {
    this.api.myBookings().subscribe({
      next: list => this.bookings.set(list),
      error: err => this.error.set(errorMessage(err)),
    });
  }

  cancel(b: Booking): void {
    this.confirming.set(null);
    this.api.cancel(b.id).subscribe({
      next: () => this.load(),
      error: err => this.error.set(errorMessage(err)),
    });
  }

  private asDate(s: string): Date {
    const [y, m, d] = s.slice(0, 10).split('-').map(Number);
    return new Date(y, m - 1, d);
  }
}
