import { HttpErrorResponse } from '@angular/common/http';

/** The backend sends errors as {"status":409,"title":"Conflict","detail":"..."}; show the detail. */
export function errorMessage(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) {
      return 'The server cannot be reached. Please try again in a moment.';
    }
    return err.error?.detail ?? `Something went wrong (${err.status}).`;
  }
  return 'Something went wrong.';
}
