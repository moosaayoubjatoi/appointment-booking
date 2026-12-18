import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { ApiService } from '../core/api.service';
import { dayLabel, isoDate, timeOf } from '../core/dates';
import { errorMessage } from '../core/errors';
import { Booking } from '../core/models';

/** Admin: the appointments of one day, like a paper calendar page. */
@Component({
  selector: 'app-admin-bookings',
  imports: [CurrencyPipe, FormsModule],
  template: `
    <h1>Day schedule</h1>
    <div class="toolbar">
      <button class="btn ghost small" (click)="shift(-1)">← Previous</button>
      <input type="date" [ngModel]="date()" (ngModelChange)="setDate($event)">
      <button class="btn ghost small" (click)="shift(1)">Next →</button>
      <button class="link" (click)="setDate(today)">Today</button>
    </div>
    <p class="muted">{{ dayLabel(date()) }} · {{ active().length }} appointment(s) · {{ revenue() | currency: 'EUR' }} expected</p>
    @if (error()) { <p class="alert">{{ error() }}</p> }

    <table class="table">
      <thead><tr><th>Time</th><th>Service</th><th>Customer</th><th>Status</th><th></th></tr></thead>
      <tbody>
        @for (b of bookings(); track b.id) {
          <tr [class.faded]="b.status === 'CANCELLED'">
            <td>{{ timeOf(b.start) }}–{{ timeOf(b.end) }}</td>
            <td>{{ b.serviceName }}</td>
            <td>{{ b.customerName }}<br><span class="muted small">{{ b.customerEmail }}</span></td>
            <td><span class="badge" [class.cancelled]="b.status === 'CANCELLED'">{{ b.status === 'BOOKED' ? 'Booked' : 'Cancelled' }}</span></td>
            <td>
              @if (b.cancellable) {
                @if (confirming() === b.id) {
                  <button class="link danger" (click)="cancel(b)">Yes, cancel</button> · <button class="link" (click)="confirming.set(null)">No</button>
                } @else {
                  <button class="link danger" (click)="confirming.set(b.id)">Cancel</button>
                }
              }
            </td>
          </tr>
        } @empty {
          <tr><td colspan="5" class="muted">No appointments on this day.</td></tr>
        }
      </tbody>
    </table>
  `,
})
export class AdminBookingsPage implements OnInit {
  private readonly api = inject(ApiService);

  protected readonly today = isoDate(new Date());
  protected readonly date = signal(this.today);
  protected readonly bookings = signal<Booking[]>([]);
  protected readonly error = signal('');
  protected readonly confirming = signal<number | null>(null);
  protected readonly active = computed(() => this.bookings().filter(b => b.status === 'BOOKED'));
  protected readonly revenue = computed(() => this.active().reduce((sum, b) => sum + b.price, 0));

  protected readonly dayLabel = dayLabel;
  protected readonly timeOf = timeOf;

  ngOnInit(): void {
    this.load();
  }

  setDate(d: string): void {
    if (d) {
      this.date.set(d);
      this.load();
    }
  }

  shift(days: number): void {
    const [y, m, d] = this.date().split('-').map(Number);
    this.setDate(isoDate(new Date(y, m - 1, d + days)));
  }

  load(): void {
    this.error.set('');
    this.api.dayBookings(this.date()).subscribe({
      next: list => this.bookings.set(list),
      error: err => this.error.set(errorMessage(err)),
    });
  }

  cancel(b: Booking): void {
    this.confirming.set(null);
    this.api.cancel(b.id).subscribe({ next: () => this.load(), error: err => this.error.set(errorMessage(err)) });
  }
}
