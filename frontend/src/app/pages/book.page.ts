import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { dayLabel, isoDate, nextDays, timeOf } from '../core/dates';
import { errorMessage } from '../core/errors';
import { Booking, ServiceItem } from '../core/models';

/**
 * The booking flow: 1. service -> 2. day -> 3. free time -> 4. confirm.
 * Anyone can look at free times; confirming needs a login. The chosen service and day travel
 * in the URL (?service=1&date=2026-12-21), so they survive the detour to the login page.
 */
@Component({
  selector: 'app-book',
  imports: [CurrencyPipe, RouterLink],
  template: `
    <h1>Book an appointment</h1>

    @if (done(); as b) {
      <section class="card success">
        <h2>Booked ✓</h2>
        <p><strong>{{ b.serviceName }}</strong> on {{ dayLabel(b.start) }} at {{ timeOf(b.start) }}–{{ timeOf(b.end) }}.</p>
        <p class="muted">You can see or cancel it under <a routerLink="/my-bookings">My bookings</a>.</p>
        <button class="btn ghost" (click)="startOver()">Book another</button>
      </section>
    } @else {
      <section class="step">
        <h2><span class="num">1</span> Choose a service</h2>
        <div class="grid services">
          @for (s of services(); track s.id) {
            <button class="choice" [class.on]="s.id === service()?.id" (click)="pickService(s)">
              <strong>{{ s.name }}</strong>
              <span class="muted">{{ s.durationMinutes }} min · {{ s.price | currency: 'EUR' }}</span>
            </button>
          } @empty {
            <p class="muted">Loading services…</p>
          }
        </div>
      </section>

      @if (service()) {
        <section class="step">
          <h2><span class="num">2</span> Choose a day</h2>
          <div class="days">
            @for (d of days; track d.getTime()) {
              <button class="day" [class.on]="isoDate(d) === date()" (click)="pickDate(isoDate(d))">
                <span>{{ d.toLocaleDateString('en-GB', { weekday: 'short' }) }}</span>
                <strong>{{ d.getDate() }}</strong>
                <span class="muted">{{ d.toLocaleDateString('en-GB', { month: 'short' }) }}</span>
              </button>
            }
          </div>
        </section>
      }

      @if (service() && date()) {
        <section class="step">
          <h2><span class="num">3</span> Choose a time <span class="muted">· {{ dayLabel(date()) }}</span></h2>
          @if (loading()) {
            <p class="muted">Looking for free times…</p>
          } @else {
            <div class="times">
              @for (s of starts(); track s) {
                <button class="time" [class.on]="s === start()" (click)="start.set(s)">{{ timeOf(s) }}</button>
              } @empty {
                <p class="muted">No free times on this day (closed or fully booked). Please pick another day.</p>
              }
            </div>
          }
        </section>
      }

      @if (start(); as s) {
        <section class="card confirm">
          <h2><span class="num">4</span> Confirm</h2>
          <p><strong>{{ service()!.name }}</strong> · {{ dayLabel(s) }} · {{ timeOf(s) }} · {{ service()!.durationMinutes }} min ·
            {{ service()!.price | currency: 'EUR' }}</p>
          @if (error()) { <p class="alert">{{ error() }}</p> }
          @if (auth.isLoggedIn()) {
            <button class="btn" [disabled]="busy()" (click)="confirm()">{{ busy() ? 'Booking…' : 'Confirm booking' }}</button>
          } @else {
            <button class="btn" (click)="loginFirst()">Log in to book</button>
          }
        </section>
      }
    }
  `,
})
export class BookPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  protected readonly auth = inject(AuthService);

  /** Optional preselection from the URL. */
  readonly serviceParam = input<string>(undefined, { alias: 'service' });
  readonly dateParam = input<string>(undefined, { alias: 'date' });

  protected readonly days = nextDays(14);
  protected readonly services = signal<ServiceItem[]>([]);
  protected readonly service = signal<ServiceItem | null>(null);
  protected readonly date = signal('');
  protected readonly starts = signal<string[]>([]);
  protected readonly start = signal<string | null>(null);
  protected readonly loading = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly done = signal<Booking | null>(null);

  protected readonly isoDate = isoDate;
  protected readonly timeOf = timeOf;
  protected readonly dayLabel = dayLabel;

  ngOnInit(): void {
    this.api.services().subscribe(list => {
      this.services.set(list);
      const pre = list.find(s => String(s.id) === this.serviceParam());
      if (pre) {
        this.service.set(pre);
        if (this.dateParam()) {
          this.pickDate(this.dateParam()!);
        }
      }
    });
  }

  pickService(s: ServiceItem): void {
    this.service.set(s);
    if (this.date()) {
      this.pickDate(this.date());
    }
  }

  pickDate(date: string): void {
    this.date.set(date);
    this.start.set(null);
    this.error.set('');
    this.loading.set(true);
    this.api.slots(this.service()!.id, date).subscribe({
      next: res => {
        this.starts.set(res.starts);
        this.loading.set(false);
      },
      error: err => {
        this.error.set(errorMessage(err));
        this.loading.set(false);
      },
    });
  }

  confirm(): void {
    this.busy.set(true);
    this.error.set('');
    this.api.book(this.service()!.id, this.start()!).subscribe({
      next: booking => {
        this.done.set(booking);
        this.busy.set(false);
      },
      error: err => {
        // 409 = someone else was faster: show the message and reload the free times.
        this.error.set(errorMessage(err));
        this.busy.set(false);
        const keep = this.error();
        this.pickDate(this.date());
        this.error.set(keep);
      },
    });
  }

  loginFirst(): void {
    const returnUrl = `/book?service=${this.service()!.id}&date=${this.date()}`;
    this.router.navigate(['/login'], { queryParams: { returnUrl } });
  }

  startOver(): void {
    this.done.set(null);
    this.start.set(null);
    this.pickDate(this.date());
  }
}
