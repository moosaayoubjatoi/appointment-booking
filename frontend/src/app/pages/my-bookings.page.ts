import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ApiService } from '../core/api.service';
import { dayLabel, timeOf } from '../core/dates';
import { errorMessage } from '../core/errors';
import { Booking } from '../core/models';

@Component({
  selector: 'app-my-bookings',
  imports: [CurrencyPipe, RouterLink],
  template: `
    <h1>My bookings</h1>
    @if (error()) { <p class="alert">{{ error() }}</p> }

    <h2>Upcoming</h2>
    @for (b of upcoming(); track b.id) {
      <article class="row">
        <div>
          <strong>{{ b.serviceName }}</strong>
          <span class="muted">{{ dayLabel(b.start) }} · {{ timeOf(b.start) }}–{{ timeOf(b.end) }} · {{ b.price | currency: 'EUR' }}</span>
        </div>
        @if (b.cancellable) {
          @if (confirming() === b.id) {
            <span class="actions"><span class="small">Cancel this booking?</span>
              <button class="btn small danger-btn" (click)="cancel(b)">Yes, cancel</button>
              <button class="link" (click)="confirming.set(null)">No</button></span>
          } @else {
            <button class="btn ghost small" (click)="confirming.set(b.id)">Cancel</button>
          }
        } @else {
          <span class="muted small">Less than 2 h left: please call to cancel</span>
        }
      </article>
    } @empty {
      <p class="muted">No upcoming appointments. <a routerLink="/book">Book one</a>.</p>
    }

    @if (past().length) {
      <h2>Past and cancelled</h2>
      @for (b of past(); track b.id) {
        <article class="row faded">
          <div>
            <strong>{{ b.serviceName }}</strong>
            <span class="muted">{{ dayLabel(b.start) }} · {{ timeOf(b.start) }}</span>
          </div>
          <span class="badge" [class.cancelled]="b.status === 'CANCELLED'">{{ b.status === 'CANCELLED' ? 'Cancelled' : 'Done' }}</span>
        </article>
      }
    }
  `,
})
export class MyBookingsPage implements OnInit {
  private readonly api = inject(ApiService);

  private readonly bookings = signal<Booking[]>([]);
  protected readonly error = signal('');
  /** Id of the booking that shows "Cancel this booking? Yes / No". */
  protected readonly confirming = signal<number | null>(null);

  /** The backend sends newest first; upcoming are shown soonest first. */
  protected readonly upcoming = computed(() =>
    this.bookings().filter(b => b.status === 'BOOKED' && new Date(b.end) > new Date()).reverse());
  protected readonly past = computed(() =>
    this.bookings().filter(b => b.status === 'CANCELLED' || new Date(b.end) <= new Date()));

  protected readonly dayLabel = dayLabel;
  protected readonly timeOf = timeOf;

  ngOnInit(): void {
    this.load();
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
}
