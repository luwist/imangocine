function parseLocalDate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function getMovieStatus(
  movie: Pick<any, 'released' | 'presale_enabled' | 'presale_days'>,
  now = new Date(),
): any {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const released = parseLocalDate(movie.released);

  if (released <= today) {
    return 'now_showing';
  }

  if (movie.presale_enabled) {
    const presaleStart = new Date(released);
    presaleStart.setDate(presaleStart.getDate() - movie.presale_days);

    if (today >= presaleStart) {
      return 'presale';
    }
  }

  return 'upcoming';
}
