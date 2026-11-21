import { ValidatorFn } from '@angular/forms';

export const selectedOptionValidator: ValidatorFn = (control) => {
  const value = control.value;

  if (value === null || value === undefined || value === '') return null;

  const isOption = typeof value === 'object' && 'id' in value && !!value.id;

  return isOption ? null : { invalidSelection: true };
};
