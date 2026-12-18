import { Component, computed, input, output } from '@angular/core';

import { Busy } from '../core/models';

interface Row {
  start: string;   // 2026-12-21T09:15:00
  time: string;    // 09:15
  hour: boolean;   // full hour: bigger label and line
  free: boolean;   // this service can start here
}

interface Block {
  top: number;     // px from the top of the strip
  height: number;
  label: string;
  time: string;
}

const STEP = 15;   // minutes per row, same grid as the backend
const ROW = 20;    // px per row

/**
 * The day as one vertical strip from opening to closing time, 15 minutes per row.
 * Taken times are striped blocks; free start times are buttons; the chosen start shows
 * a block exactly as long as the service, so you can see why some times do not fit.
 * Used by customers (pick a time) and by the admin (read-only, blocks labelled with names).
 */
@Component({
  selector: 'app-day-strip',
  template: `
    @if (rows().length) {
      <div class="strip" [style.height.px]="rows().length * row">
        @for (r of rows(); track r.start) {
          @if (r.free && !readonly()) {
            <button type="button" class="row free" [class.hour]="r.hour" (click)="pick.emit(r.start)"
                    [attr.aria-label]="'Start at ' + r.time" [attr.aria-pressed]="r.start === selected()">
              <span class="t">{{ r.time }}</span>
            </button>
          } @else {
            <div class="row" [class.hour]="r.hour" [class.closed]="!r.free && !readonly()">
              <span class="t">{{ r.time }}</span>
            </div>
          }
        }
        @for (b of blocks(); track b.top) {
          <div class="block busy" [style.top.px]="b.top" [style.height.px]="b.height">
            <span>{{ b.label }}</span>
          </div>
        }
        @if (preview(); as p) {
          <div class="block mine" [style.top.px]="p.top" [style.height.px]="p.height" aria-live="polite">
            <span><strong>{{ p.label }}</strong> {{ p.time }}</span>
          </div>
        }
        <span class="edge" [style.top.px]="rows().length * row">{{ closeLabel() }}</span>
      </div>
    }
  `,
  styleUrl: './day-strip.css',
})
export class DayStrip {
  readonly date = input.required<string>();          // 2026-12-21
  readonly open = input<string | null>(null);        // 09:00:00
  readonly close = input<string | null>(null);
  readonly busy = input<Busy[]>([]);
  readonly starts = input<string[]>([]);
  readonly duration = input(30);
  readonly selected = input<string | null>(null);
  readonly serviceName = input('');
  readonly readonly = input(false);
  readonly pick = output<string>();

  protected readonly row = ROW;

  private readonly openMin = computed(() => toMin(this.open()));
  private readonly closeMin = computed(() => toMin(this.close()));

  protected readonly rows = computed<Row[]>(() => {
    const open = this.openMin();
    const close = this.closeMin();
    if (open === null || close === null) {
      return [];
    }
    const free = new Set(this.starts());
    const rows: Row[] = [];
    for (let m = open; m < close; m += STEP) {
      const time = toTime(m);
      const start = `${this.date()}T${time}:00`;
      rows.push({ start, time, hour: m % 60 === 0, free: free.has(start) });
    }
    return rows;
  });

  protected readonly blocks = computed<Block[]>(() =>
    this.busy().map(b => this.place(b.start, b.end, b.label ?? 'Taken')));

  protected readonly preview = computed<Block | null>(() => {
    const s = this.selected();
    if (!s || this.readonly()) {
      return null;
    }
    const end = toTime(toMin(s.slice(11, 19))! + this.duration());
    return this.place(s, `${this.date()}T${end}:00`, this.serviceName());
  });

  protected readonly closeLabel = computed(() => toTime(this.closeMin() ?? 0));

  private place(start: string, end: string, label: string): Block {
    const from = toMin(start.slice(11, 19))!;
    const to = toMin(end.slice(11, 19))!;
    return {
      top: ((from - this.openMin()!) / STEP) * ROW,
      height: ((to - from) / STEP) * ROW,
      label,
      time: `${toTime(from)}–${toTime(to)}`,
    };
  }
}

function toMin(t: string | null): number | null {
  if (!t) {
    return null;
  }
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

function toTime(min: number): string {
  return `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
}
