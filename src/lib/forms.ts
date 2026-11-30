import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { z } from 'zod';

import { ApiError } from '../api/client';

/**
 * Copies API field errors onto form fields. Returns the message to show at the
 * form level (for non-field errors), or null when everything was mapped.
 */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
): string | null {
  if (!(error instanceof ApiError)) return error instanceof Error ? error.message : 'Something went wrong.';
  let mapped = false;
  for (const field of fields) {
    const messages = error.fieldErrors[field as string];
    if (messages?.length) {
      setError(field, { message: messages.join(' ') });
      mapped = true;
    }
  }
  return mapped ? null : error.message;
}

/** Client-side mirror of the API's base password rules (the API also rejects common passwords). */
export const passwordSchema = z
  .string()
  .min(12, 'At least 12 characters.')
  .max(128, 'At most 128 characters.')
  .refine((value) => !/\s/.test(value), 'Passwords cannot contain spaces.');
