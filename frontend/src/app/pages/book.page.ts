import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { dayLabel, isoDate, nextDays, timeOf } from '../core/dates';
import { errorMessage } from '../core/errors';
import { Booking, Slots, ServiceItem } from '../core/models';
import { DayStrip } from '../ui/day-strip';

/**
 * The booking page: the price list on the left, the chosen day as a strip on the right.
 * Anyone can look at free times; booking needs a login. Service and day travel in the URL
 * (?service=1&date=2026-12-21), so they survive the detour to the login page.
 */
@Component({
  selector: 'app-book',
  imports: [CurrencyPipe, RouterLink, DayStrip],
  template: `
    <div class="book">
      <section class="menu" aria-labelledby="menu-title">
        <h1 id="menu-title">Book a chair</h1>
        <p class="lede">Pick a service, then a start time on the day. Striped times are already taken.</p>
        <ul class="prices">
          @for (s of services(); track s.id) {
            <li>
              <button type="button" [class.on]="s.id === service()?.id" (click)="pickService(s)" [attr.aria-pressed]="s.id === service()?.id">
                <span class="name">{{ s.name }}</span>
                <span class="leader" aria-hidden="true"></span>
                <span class="price">{{ s.price | currency: 'EUR' }}</span>
                <span class="dur">{{ s.durationMinutes }} minutes</span>
              </button>
            </li>
          } @empty {
            <li class="muted">Loading the price list…</li>
          }
        </ul>
      </section>

      <section class="day" aria-label="Choose a day and time">
        <div class="days">
          @for (p of leading; track $index) { <span class="pad"></span> }
          @for (d of days; track d.getTime()) {
            <button type="button" class="dayname" [class.on]="isoDate(d) === date()" (click)="pickDate(isoDate(d))"
                    [attr.aria-pressed]="isoDate(d) === date()">
              <span>{{ d.toLocaleDateString('en-GB', { weekday: 'short' }) }}</span>
              <strong>{{ d.getDate() }}</strong>
            </button>
          }
        </div>

        <div class="summary" [class.ready]="start() && !done()" [class.done]="done()">
          @if (done(); as b) {
            <p><strong>Booked.</strong> {{ b.serviceName }} on {{ dayLabel(b.start) }}, {{ timeOf(b.start) }}–{{ timeOf(b.end) }}.
              It is listed under <a routerLink="/my-bookings">My bookings</a>.</p>
            <button class="btn ghost" type="button" (click)="startOver()">Book another time</button>
          } @else if (start(); as s) {
            <p><strong>{{ service()!.name }}</strong>, {{ dayLabel(s) }}, {{ timeOf(s) }}–{{ endTime() }}
              <span class="muted">({{ service()!.price | currency: 'EUR' }})</span></p>
            @if (auth.isLoggedIn()) {
              <button class="btn" type="button" [disabled]="busy()" (click)="confirm()">{{ busy() ? 'Booking…' : 'Book ' + timeOf(s) }}</button>
            } @else {
              <button class="btn" type="button" (click)="loginFirst()">Log in to book</button>
            }
          } @else {
            <p class="muted">{{ hint() }}</p>
          }
          @if (error()) { <p class="alert" role="alert">{{ error() }}</p> }
        </div>

        <h2 class="dayhead">{{ date() ? dayLabel(date()) : '' }}</h2>
        @if (slots(); as sl) {
          @if (sl.open) {
            <app-day-strip [date]="sl.date" [open]="sl.open" [close]="sl.close" [busy]="sl.busy" [starts]="sl.starts"
                           [duration]="sl.durationMinutes" [selected]="start()" [serviceName]="service()?.name ?? ''"
                           (pick)="pickStart($event)" />
          } @else {
            <p class="closed-day">Closed on this day. Choose another day above.</p>
          }
        }
      </section>
    </div>
  `,
  styleUrl: './book.page.css',
})
export class BookPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  protected readonly auth = inject(AuthService);

  readonly serviceParam = input<string>(undefined, { alias: 'service' });
  readonly dateParam = input<string>(undefined, { alias: 'date' });

  protected readonly days = nextDays(14);
  /** Empty cells so the first day sits under its weekday (columns run Monday to Sunday). */
  protected readonly leading = Array.from({ length: (this.days[0].getDay() + 6) % 7 });
  protected readonly services = signal<ServiceItem[]>([]);
  protected readonly service = signal<ServiceItem | null>(null);
  protected readonly date = signal(isoDate(new Date()));
  protected readonly slots = signal<Slots | null>(null);
  protected readonly start = signal<string | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly done = signal<Booking | null>(null);

  protected readonly hint = computed(() => {
    const sl = this.slots();
    if (!sl) return 'Loading the day…';
    if (!sl.open) return 'The shop is closed on this day.';
    if (!sl.starts.length) return 'No free start times left on this day. Try another day.';
    return `${sl.starts.length} free start times for ${this.service()?.name ?? 'this service'}. Choose one in the day below.`;
  });

  protected readonly endTime = computed(() => {
    const s = this.start();
    if (!s) return '';
    const [h, m] = s.slice(11, 16).split(':').map(Number);
    const end = h * 60 + m + (this.service()?.durationMinutes ?? 0);
    return `${String(Math.floor(end / 60)).padStart(2, '0')}:${String(end % 60).padStart(2, '0')}`;
  });

  protected readonly isoDate = isoDate;
  protected readonly timeOf = timeOf;
  protected readonly dayLabel = dayLabel;

  ngOnInit(): void {
    if (this.dateParam()) {
      this.date.set(this.dateParam()!);
    }
    this.api.services().subscribe(list => {
      this.services.set(list);
      const chosen = list.find(s => String(s.id) === this.serviceParam()) ?? list[0];
      if (chosen) {
        this.pickService(chosen);
      }
    });
  }

  pickService(s: ServiceItem): void {
    this.service.set(s);
    this.load();
  }

  pickDate(date: string): void {
    this.date.set(date);
    this.load();
  }

  pickStart(start: string): void {
    this.start.set(start);
    this.error.set('');
  }

  confirm(): void {
    this.busy.set(true);
    this.error.set('');
    this.api.book(this.service()!.id, this.start()!).subscribe({
      next: booking => {
        this.done.set(booking);
        this.busy.set(false);
        this.load(false);
      },
      error: err => {
        // 409: someone else was faster. Keep the message and show the day as it is now.
        const message = errorMessage(err);
        this.busy.set(false);
        this.load();
        this.error.set(message);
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
  }

  private load(resetChoice = true): void {
    if (resetChoice) {
      this.start.set(null);
      this.done.set(null);
    }
    this.error.set('');
    this.api.slots(this.service()!.id, this.date()).subscribe({
      next: res => this.slots.set(res),
      error: err => this.error.set(errorMessage(err)),
    });
  }
}
