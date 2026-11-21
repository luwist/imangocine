import { ValidatorFn } from '@angular/forms';
import { parseDate } from '@app/utils';

const MS_PER_DAY = 86_400_000;

export function maxRangeValidator(startControl: string, maxDays: number): ValidatorFn {
  return (control) => {
    const to = parseDate(control.value);
    const from = parseDate(control.parent?.get(startControl)?.value);
    if (!from || !to) return null;

    const days = Math.round((to.getTime() - from.getTime()) / MS_PER_DAY);
    return days > maxDays ? { rangeTooLong: true } : null;
  };
}
