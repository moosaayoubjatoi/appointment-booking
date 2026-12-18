// Small date helpers. Dates are built from local parts, never with toISOString(),
// because toISOString() converts to UTC and can shift the day.

export function isoDate(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function nextDays(count: number): Date[] {
  const today = new Date();
  return Array.from({ length: count }, (_, i) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + i));
}

/** "2026-12-21T09:30:00" -> "09:30" */
export function timeOf(dateTime: string): string {
  return dateTime.slice(11, 16);
}

/** "2026-12-21T09:30:00" -> "Mon, 21 Dec 2026" */
export function dayLabel(dateTimeOrDate: string): string {
  const [y, m, d] = dateTimeOrDate.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
