import { ValidatorFn } from '@angular/forms';
import { parseDate } from '@app/utils';

const JS_DAY_BY_LABEL: Record<string, number> = {
  Dom: 0,
  Lun: 1,
  Mar: 2,
  Mié: 3,
  Jue: 4,
  Vie: 5,
  Sáb: 6,
};

export function daysInRangeValidator(startControl: string, daysControl: string): ValidatorFn {
  return (control) => {
    const to = parseDate(control.value);
    const from = parseDate(control.parent?.get(startControl)?.value);
    const days: string[] = control.parent?.get(daysControl)?.value ?? [];

    if (!from || !to || to < from || days.length === 0) return null;

    const wanted = new Set(days.map((label) => JS_DAY_BY_LABEL[label]));
    const cursor = new Date(from);

    while (cursor <= to) {
      if (wanted.has(cursor.getDay())) return null;
      cursor.setDate(cursor.getDate() + 1);
    }

    return { noMatchingDays: true };
  };
}
