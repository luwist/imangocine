import { ValidatorFn } from '@angular/forms';
import { parseDate } from '@app/utils';

export const birthDateValidator: ValidatorFn = (control) => {
  if (!control.value) return null;

  const date = parseDate(control.value);
  if (!date) return { invalidDate: true };

  return date > new Date() ? { futureDate: true } : null;
};
