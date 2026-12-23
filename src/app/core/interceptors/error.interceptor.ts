import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';

export interface NormalizedApiError {
  status: number;
  message: string;
  details?: string[];
  validationErrors?: Record<string, string[]>;
}

function extractValidationDetails(errors?: Record<string, string[]>): string[] {
  if (!errors) return [];
  return Object.entries(errors).flatMap(([field, messages]) =>
    messages.map((msg) => (field === 'General' ? msg : `${field}: ${msg}`))
  );
}

function defaultMessageForStatus(status: number): string {
  switch (status) {
    case 0:
      return 'Unable to reach the FoodBridge API server. Please ensure the backend is running.';
    case 400:
      return 'Please check the highlighted form fields and try again.';
    case 401:
      return 'Your session is invalid or expired. Please sign in again.';
    case 403:
      return 'You do not have permission to perform this action.';
    case 404:
      return 'The requested service or record could not be found.';
    case 409:
      return 'This action conflicts with the current state. Please refresh and try again.';
    default:
      return 'An unexpected server error occurred. Please try again shortly.';
  }
}

export const errorInterceptor: HttpInterceptorFn = (req, next) =>
  next(req).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse) {
        const body =
          error.error && typeof error.error === 'object'
            ? (error.error as {
                message?: string;
                Message?: string;
                errors?: Record<string, string[]>;
                Errors?: Record<string, string[]>;
              })
            : null;

        const validationErrors = body?.errors ?? body?.Errors;
        const details = extractValidationDetails(validationErrors);
        const serverMessage = body?.message ?? body?.Message;

        const normalized: NormalizedApiError = {
          status: error.status,
          message: serverMessage?.trim() || defaultMessageForStatus(error.status),
          details: details.length > 0 ? details : undefined,
          validationErrors
        };

        return throwError(() => normalized);
      }

      return throwError(() => error);
    })
  );
