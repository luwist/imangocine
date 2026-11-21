import { ValidationErrors, ValidatorFn } from '@angular/forms';
import { parseDate } from '@app/utils';

export interface DateRangeOptions {
  startControl?: string;
  endControl?: string;
  maxDays?: number;
}

const MS_PER_DAY = 86_400_000;

export function dateRangeValidator(options: DateRangeOptions = {}): ValidatorFn {
  const { startControl = 'startDate', endControl = 'endDate', maxDays = 90 } = options;

  return (group): ValidationErrors | null => {
    const from = parseDate(group.get(startControl)?.value);
    const to = parseDate(group.get(endControl)?.value);
    if (!from || !to) return null;

    return (to.getTime() - from.getTime()) / MS_PER_DAY > maxDays ? { rangeTooLong: true } : null;
  };
}
