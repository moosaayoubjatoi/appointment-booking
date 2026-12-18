// The JSON shapes the backend sends and receives (same names as the Java records).

export type Role = 'CUSTOMER' | 'ADMIN';

export interface User {
  id: number;
  email: string;
  fullName: string;
  role: Role;
}

export interface TokenResponse {
  token: string;
  user: User;
}

export interface ServiceItem {
  id: number;
  name: string;
  durationMinutes: number;
  price: number;
  active: boolean;
}

export interface Slots {
  date: string; // 2026-12-21
  serviceId: number;
  durationMinutes: number;
  starts: string[]; // 2026-12-21T09:00:00
}

export interface Booking {
  id: number;
  serviceName: string;
  durationMinutes: number;
  price: number;
  start: string;
  end: string;
  status: 'BOOKED' | 'CANCELLED';
  cancellable: boolean;
  customerName: string | null;
  customerEmail: string | null;
}

export interface DayHours {
  dayOfWeek: number; // 1 = Monday
  open: boolean;
  openTime: string | null; // 09:00:00
  closeTime: string | null;
}

export interface ClosedDay {
  day: string;
  reason: string | null;
}
