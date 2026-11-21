export function parseDate(value: string | null | undefined): Date | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value ?? '');

  if (!match) {
    return null;
  }

  const [, day, month, year] = match.map(Number);
  const date = new Date(year, month - 1, day);

  const isRealDate =
    date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;

  return isRealDate ? date : null;
}

export function toIsoDate(value: string): string {
  const [day, month, year] = value.split('/');

  return `${year}-${month}-${day}`;
}
