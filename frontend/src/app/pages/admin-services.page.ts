import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { ApiService } from '../core/api.service';
import { errorMessage } from '../core/errors';
import { ServiceItem } from '../core/models';

type Draft = Omit<ServiceItem, 'id'> & { id?: number };

/** Admin: add and edit services. Services are switched off (inactive), never deleted. */
@Component({
  selector: 'app-admin-services',
  imports: [CurrencyPipe, FormsModule],
  template: `
    <h1>Price list</h1>
    <p class="muted">What customers can book. Switch a service off instead of deleting it; old bookings keep it.</p>
    @if (error()) { <p class="alert">{{ error() }}</p> }
    <table class="table">
      <thead><tr><th>Name</th><th>Duration</th><th>Price</th><th>Customers can book</th><th></th></tr></thead>
      <tbody>
        @for (s of services(); track s.id) {
          <tr [class.faded]="!s.active">
            <td>{{ s.name }}</td><td>{{ s.durationMinutes }} min</td><td>{{ s.price | currency: 'EUR' }}</td>
            <td>{{ s.active ? 'Yes' : 'No' }}</td>
            <td><button class="link" (click)="edit(s)">Edit</button></td>
          </tr>
        }
      </tbody>
    </table>

    <section class="panel">
      <h2>{{ draft().id ? 'Change ' + draft().name : 'Add a service' }}</h2>
      <form class="inline-form service-form" (ngSubmit)="save()">
        <label>Name <input name="name" [(ngModel)]="draft().name" required maxlength="100"></label>
        <label>Duration
          <select name="duration" [(ngModel)]="draft().durationMinutes">
            @for (m of durations; track m) { <option [ngValue]="m">{{ m }} min</option> }
          </select>
        </label>
        <label>Price (EUR) <input name="price" type="number" min="0" step="0.5" [(ngModel)]="draft().price" required></label>
        <div class="form-foot">
          <label class="check"><input name="active" type="checkbox" [(ngModel)]="draft().active"> Customers can book it</label>
          <div class="actions">
            @if (draft().id) { <button type="button" class="link" (click)="reset()">Cancel</button> }
            <button class="btn">{{ draft().id ? 'Save changes' : 'Add service' }}</button>
          </div>
        </div>
      </form>
    </section>
  `,
})
export class AdminServicesPage implements OnInit {
  private readonly api = inject(ApiService);

  protected readonly durations = [15, 30, 45, 60, 75, 90, 120];
  protected readonly services = signal<ServiceItem[]>([]);
  protected readonly draft = signal<Draft>(this.empty());
  protected readonly error = signal('');

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.api.allServices().subscribe({ next: l => this.services.set(l), error: e => this.error.set(errorMessage(e)) });
  }

  edit(s: ServiceItem): void {
    this.draft.set({ ...s });
  }

  reset(): void {
    this.draft.set(this.empty());
  }

  save(): void {
    this.error.set('');
    this.api.saveService(this.draft()).subscribe({
      next: () => {
        this.reset();
        this.load();
      },
      error: e => this.error.set(errorMessage(e)),
    });
  }

  private empty(): Draft {
    return { name: '', durationMinutes: 30, price: 20, active: true };
  }
}
