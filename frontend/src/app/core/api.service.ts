import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';
import { Booking, ClosedDay, DayHours, ServiceItem, Slots } from './models';

/** All calls to the backend in one place. Components never build URLs themselves. */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;

  // Customers
  services(): Observable<ServiceItem[]> {
    return this.http.get<ServiceItem[]>(`${this.api}/services`);
  }

  slots(serviceId: number, date: string): Observable<Slots> {
    return this.http.get<Slots>(`${this.api}/slots`, { params: { serviceId, date } });
  }

  book(serviceId: number, start: string): Observable<Booking> {
    return this.http.post<Booking>(`${this.api}/bookings`, { serviceId, start });
  }

  myBookings(): Observable<Booking[]> {
    return this.http.get<Booking[]>(`${this.api}/bookings/mine`);
  }

  cancel(id: number): Observable<Booking> {
    return this.http.post<Booking>(`${this.api}/bookings/${id}/cancel`, {});
  }

  // Admin
  dayBookings(date: string): Observable<Booking[]> {
    return this.http.get<Booking[]>(`${this.api}/admin/bookings`, { params: { date } });
  }

  allServices(): Observable<ServiceItem[]> {
    return this.http.get<ServiceItem[]>(`${this.api}/admin/services`);
  }

  saveService(s: Omit<ServiceItem, 'id'> & { id?: number }): Observable<ServiceItem> {
    const body = { name: s.name, durationMinutes: s.durationMinutes, price: s.price, active: s.active };
    return s.id
      ? this.http.put<ServiceItem>(`${this.api}/admin/services/${s.id}`, body)
      : this.http.post<ServiceItem>(`${this.api}/admin/services`, body);
  }

  openingHours(): Observable<{ days: DayHours[] }> {
    return this.http.get<{ days: DayHours[] }>(`${this.api}/admin/opening-hours`);
  }

  saveOpeningHours(days: DayHours[]): Observable<{ days: DayHours[] }> {
    return this.http.put<{ days: DayHours[] }>(`${this.api}/admin/opening-hours`, { days });
  }

  closedDays(): Observable<ClosedDay[]> {
    return this.http.get<ClosedDay[]>(`${this.api}/admin/closed-days`);
  }

  addClosedDay(day: string, reason: string): Observable<ClosedDay> {
    return this.http.post<ClosedDay>(`${this.api}/admin/closed-days`, { day, reason });
  }

  removeClosedDay(day: string): Observable<void> {
    return this.http.delete<void>(`${this.api}/admin/closed-days/${day}`);
  }
}
