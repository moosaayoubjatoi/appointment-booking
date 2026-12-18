import { Component, input } from '@angular/core';

/** The shop mark: open scissors, one red and one blue blade like a barber pole. Same drawing as favicon.svg. */
@Component({
  selector: 'app-logo',
  template: `
    <svg [attr.width]="size()" [attr.height]="size()" viewBox="0 0 64 64" aria-hidden="true">
      <path d="M21.6 38.4 L27.2 41.6 L46.4 4.2 Z" fill="var(--red)"/>
      <path d="M42.4 38.4 L36.8 41.6 L17.6 4.2 Z" fill="var(--blue)"/>
      <path d="M23.6 44.4 L24.6 40.4 M40.4 44.4 L39.4 40.4" stroke="var(--ink)" stroke-width="4.6" stroke-linecap="round"/>
      <circle cx="19" cy="50.5" r="7.4" fill="none" stroke="var(--ink)" stroke-width="4.6"/>
      <circle cx="45" cy="50.5" r="7.4" fill="none" stroke="var(--ink)" stroke-width="4.6"/>
      <circle cx="32" cy="27.6" r="3.4" fill="var(--ink)" stroke="var(--paper)" stroke-width="1.6"/>
    </svg>
  `,
  styles: `:host { display: inline-flex; }`,
})
export class Logo {
  readonly size = input(40);
}
