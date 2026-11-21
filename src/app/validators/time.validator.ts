import { ValidatorFn } from '@angular/forms';

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export const timeValidator: ValidatorFn = (control) =>
  !control.value || TIME_PATTERN.test(control.value) ? null : { invalidTime: true };
