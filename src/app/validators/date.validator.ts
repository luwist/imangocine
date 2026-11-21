import { ValidatorFn } from '@angular/forms';
import { parseDate } from '@app/utils';

export const dateValidator: ValidatorFn = (control) =>
  !control.value || parseDate(control.value) ? null : { invalidDate: true };
