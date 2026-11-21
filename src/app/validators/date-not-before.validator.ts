import { ValidatorFn } from '@angular/forms';
import { parseDate } from '@app/utils';

export function dateNotBeforeValidator(otherControl: string): ValidatorFn {
  return (control) => {
    const date = parseDate(control.value);
    const other = parseDate(control.parent?.get(otherControl)?.value);

    if (!date || !other) return null;

    return date < other ? { dateBeforeStart: true } : null;
  };
}
