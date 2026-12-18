import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { ApiService } from '../core/api.service';
import { dayLabel, isoDate, timeOf } from '../core/dates';
import { errorMessage } from '../core/errors';
import { Booking, Busy, ClosedDay, DayHours } from '../core/models';
import { DayStrip } from '../ui/day-strip';

/** Shop owner: one day of appointments, drawn as the same day strip customers see, with names. */
@Component({
  selector: 'app-admin-bookings',
  imports: [CurrencyPipe, FormsModule, DayStrip],
  template: `
    <h1>Day schedule</h1>
    <div class="actions">
      <button class="btn small ghost" type="button" (click)="shift(-1)">Previous day</button>
      <input type="date" aria-label="Day" [ngModel]="date()" (ngModelChange)="setDate($event)">
      <button class="btn small ghost" type="button" (click)="shift(1)">Next day</button>
      <button class="link" type="button" (click)="setDate(today)">Today</button>
    </div>
    @if (error()) { <p class="alert" role="alert">{{ error() }}</p> }

    <div class="admin-day">
      <section>
        <h2>{{ dayLabel(date()) }}</h2>
        @if (hours(); as h) {
          <app-day-strip [date]="date()" [open]="h.open" [close]="h.close" [busy]="blocks()" [readonly]="true" />
        } @else {
          <p class="muted">Closed on this day.</p>
        }
      </section>
      <section>
        <h2>{{ active().length }} {{ active().length === 1 ? 'appointment' : 'appointments' }}, {{ revenue() | currency: 'EUR' }}</h2>
        <table class="table">
          <thead><tr><th>Time</th><th>Customer</th><th></th></tr></thead>
          <tbody>
            @for (b of bookings(); track b.id) {
              <tr [class.faded]="b.status === 'CANCELLED'">
                <td>{{ timeOf(b.start) }}–{{ timeOf(b.end) }}<br><span class="muted">{{ b.serviceName }}</span></td>
                <td>{{ b.customerName }}<br><span class="muted">{{ b.customerEmail }}</span></td>
                <td>
                  @if (b.status === 'CANCELLED') {
                    <span class="tag red">Cancelled</span>
                  } @else if (b.cancellable) {
                    @if (confirming() === b.id) {
                      <button class="link danger" type="button" (click)="cancel(b)">Cancel booking</button><br>
                      <button class="link" type="button" (click)="confirming.set(null)">Keep it</button>
                    } @else {
                      <button class="link" type="button" (click)="confirming.set(b.id)">Cancel…</button>
                    }
                  }
                </td>
              </tr>
            } @empty {
              <tr><td colspan="3" class="muted">No appointments on this day.</td></tr>
            }
          </tbody>
        </table>
      </section>
    </div>
  `,
  styles: `
    .admin-day { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 48px; align-items: start; }
    @media (max-width: 860px) { .admin-day { grid-template-columns: minmax(0, 1fr); } }
  `,
})
export class AdminBookingsPage implements OnInit {
  private readonly api = inject(ApiService);

  protected readonly today = isoDate(new Date());
  protected readonly date = signal(this.today);
  protected readonly bookings = signal<Booking[]>([]);
  private readonly week = signal<DayHours[]>([]);
  private readonly closedDays = signal<ClosedDay[]>([]);
  protected readonly error = signal('');
  protected readonly confirming = signal<number | null>(null);

  protected readonly active = computed(() => this.bookings().filter(b => b.status === 'BOOKED'));
  protected readonly revenue = computed(() => this.active().reduce((sum, b) => sum + b.price, 0));
  protected readonly blocks = computed<Busy[]>(() =>
    this.active().map(b => ({ start: b.start, end: b.end, label: `${b.customerName}, ${b.serviceName}` })));

  /** Opening hours for the chosen date, worked out from the weekly hours and the closed days. */
  protected readonly hours = computed(() => {
    const d = this.date();
    if (this.closedDays().some(c => c.day === d)) return null;
    const [y, m, day] = d.split('-').map(Number);
    const weekday = ((new Date(y, m - 1, day).getDay() + 6) % 7) + 1; // 1 = Monday
    const h = this.week().find(w => w.dayOfWeek === weekday);
    return h?.open ? { open: h.openTime, close: h.closeTime } : null;
  });

  protected readonly dayLabel = dayLabel;
  protected readonly timeOf = timeOf;

  ngOnInit(): void {
    this.api.openingHours().subscribe({ next: w => this.week.set(w.days), error: e => this.error.set(errorMessage(e)) });
    this.api.closedDays().subscribe({ next: c => this.closedDays.set(c), error: e => this.error.set(errorMessage(e)) });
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
