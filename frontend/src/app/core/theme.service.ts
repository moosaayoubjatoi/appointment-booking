import { Injectable, signal } from '@angular/core';

export type Theme = 'light' | 'dark';

const KEY = 'quickcut.theme';

/**
 * Light or dark theme. The first visit follows the system setting; a click on the toggle
 * is remembered in localStorage. The theme is a data-theme attribute on <html>, and the CSS
 * switches its colour variables on it. index.html sets it before Angular starts, so there is no flash.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly theme = signal<Theme>(document.documentElement.dataset['theme'] === 'dark' ? 'dark' : 'light');

  toggle(): void {
    const next: Theme = this.theme() === 'dark' ? 'light' : 'dark';
    this.theme.set(next);
    document.documentElement.dataset['theme'] = next;
    localStorage.setItem(KEY, next);
  }
}
