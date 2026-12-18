import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { ApiService } from '../core/api.service';
import { WEEKDAYS, dayLabel, isoDate } from '../core/dates';
import { errorMessage } from '../core/errors';
import { ClosedDay, DayHours } from '../core/models';

/** Admin: weekly opening hours and single closed days (holidays). */
@Component({
  selector: 'app-admin-hours',
  imports: [FormsModule],
  template: `
    <h1>Opening hours</h1>
    @if (error()) { <p class="alert">{{ error() }}</p> }
    @if (saved()) { <p class="ok">Saved.</p> }

    <section class="panel">
      <h2>Every week</h2>
      <p class="muted">Changes apply to new bookings. Existing appointments stay where they are.</p>
      @for (d of week(); track d.dayOfWeek) {
        <div class="hours-row">
          <label class="check"><input type="checkbox" [(ngModel)]="d.open" [name]="'open' + d.dayOfWeek"> {{ weekdays[d.dayOfWeek - 1] }}</label>
          @if (d.open) {
            <input type="time" step="900" [(ngModel)]="d.openTime" [name]="'from' + d.dayOfWeek">
            <span>to</span>
            <input type="time" step="900" [(ngModel)]="d.closeTime" [name]="'to' + d.dayOfWeek">
          } @else {
            <span class="muted">Closed</span>
          }
        </div>
      }
      <button class="btn" (click)="saveWeek()">Save opening hours</button>
    </section>

    <section class="panel">
      <h2>Closed days</h2>
      <form class="inline-form" (ngSubmit)="addClosed()">
        <label>Date <input type="date" name="day" [(ngModel)]="newDay" [min]="today" required></label>
        <label>Reason <input name="reason" [(ngModel)]="newReason" placeholder="e.g. Public holiday" maxlength="200"></label>
        <div class="actions"><button class="btn">Add closed day</button></div>
      </form>
      @for (c of closed(); track c.day) {
        <div class="closed-row">
          <div><strong>{{ dayLabel(c.day) }}</strong> <span class="muted">{{ c.reason }}</span></div>
          <button class="link danger" (click)="removeClosed(c.day)">Remove</button>
        </div>
      } @empty {
        <p class="muted">No closed days planned. Add holidays here so nobody can book them.</p>
      }
    </section>
  `,
})
export class AdminHoursPage implements OnInit {
  private readonly api = inject(ApiService);

  protected readonly weekdays = WEEKDAYS;
  protected readonly today = isoDate(new Date());
  protected readonly week = signal<DayHours[]>([]);
  protected readonly closed = signal<ClosedDay[]>([]);
  protected readonly error = signal('');
  protected readonly saved = signal(false);
  protected newDay = '';
  protected newReason = '';

  protected readonly dayLabel = dayLabel;

  ngOnInit(): void {
    this.api.openingHours().subscribe({ next: w => this.week.set(w.days.map(d => this.short(d))), error: e => this.fail(e) });
    this.loadClosed();
  }

  saveWeek(): void {
    this.error.set('');
    this.saved.set(false);
    const days = this.week().map(d => ({
      ...d,
      openTime: d.open ? this.long(d.openTime ?? '09:00') : null,
      closeTime: d.open ? this.long(d.closeTime ?? '17:00') : null,
    }));
    this.api.saveOpeningHours(days).subscribe({
      next: w => {
        this.week.set(w.days.map(d => this.short(d)));
        this.saved.set(true);
      },
      error: e => this.fail(e),
    });
  }

  addClosed(): void {
    if (!this.newDay) {
      return;
    }
    this.api.addClosedDay(this.newDay, this.newReason).subscribe({
      next: () => {
        this.newDay = '';
        this.newReason = '';
        this.loadClosed();
      },
      error: e => this.fail(e),
    });
  }

  removeClosed(day: string): void {
    this.api.removeClosedDay(day).subscribe({ next: () => this.loadClosed(), error: e => this.fail(e) });
  }

  private loadClosed(): void {
    this.api.closedDays().subscribe({ next: l => this.closed.set(l), error: e => this.fail(e) });
  }

  /** The time input works with "09:00", the API with "09:00:00". */
  private short(d: DayHours): DayHours {
    return { ...d, openTime: d.openTime?.slice(0, 5) ?? '09:00', closeTime: d.closeTime?.slice(0, 5) ?? '17:00' };
  }

  private long(t: string): string {
    return t.length === 5 ? `${t}:00` : t;
  }

  private fail(e: unknown): void {
    this.error.set(errorMessage(e));
  }
}
