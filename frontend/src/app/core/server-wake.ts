import { HttpInterceptorFn } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';

/** How long a request may take before we tell the visitor the server is waking up. */
const SLOW_AFTER_MS = 2500;

/**
 * The live demo runs on free hosting that sleeps after 15 minutes without visitors; the first request
 * then takes up to a minute. This counts requests that are slower than SLOW_AFTER_MS, so the page can
 * explain the wait instead of looking broken.
 */
@Injectable({ providedIn: 'root' })
export class ServerWake {
  private readonly slowRequests = signal(0);
  readonly waking = computed(() => this.slowRequests() > 0);

  track(): () => void {
    let slow = false;
    const timer = setTimeout(() => {
      slow = true;
      this.slowRequests.update((n) => n + 1);
    }, SLOW_AFTER_MS);
    return () => {
      clearTimeout(timer);
      if (slow) this.slowRequests.update((n) => n - 1);
    };
  }
}

export const serverWakeInterceptor: HttpInterceptorFn = (req, next) => {
  const done = inject(ServerWake).track();
  return next(req).pipe(finalize(done));
};
