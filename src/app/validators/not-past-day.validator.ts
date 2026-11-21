import { ValidatorFn } from '@angular/forms';
import { parseDate } from '@app/utils';

export const notPastDateValidator: ValidatorFn = (control) => {
  const date = parseDate(control.value);
  if (!date) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return date < today ? { pastDate: true } : null;
};
