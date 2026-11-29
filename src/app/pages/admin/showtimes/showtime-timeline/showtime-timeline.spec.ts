import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ShowtimeTimeline } from './showtime-timeline';

const TIME_ZONE = 'America/Argentina/Buenos_Aires';

function argentinaDateKey(value: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: TIME_ZONE,
  }).formatToParts(value);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? '';

  return `${part('year')}-${part('month')}-${part('day')}`;
}

describe('ShowtimeTimeline', () => {
  let component: ShowtimeTimeline;
  let fixture: ComponentFixture<ShowtimeTimeline>;

  const todayKey = argentinaDateKey(new Date());
  const tomorrowKey = argentinaDateKey(new Date(Date.now() + 86_400_000));
  const showtimes = [
    {
      id: 'late',
      starts_at: `${todayKey}T22:00:00-03:00`,
      language: 'dubbed',
      format: '3D',
      is_active: true,
      movie: { title: 'Película tarde', duration: 120, poster: 'late.jpg' },
      room: { name: 'Sala 2' },
    },
    {
      id: 'early',
      starts_at: `${todayKey}T20:30:00-03:00`,
      language: 'subtitled',
      format: '2D',
      is_active: true,
      movie: { title: 'Película temprano', duration: 100, poster: 'early.jpg' },
      room: { name: 'Sala 1' },
    },
    {
      id: 'future',
      starts_at: `${tomorrowKey}T18:00:00-03:00`,
      language: 'original',
      format: '2D',
      is_active: true,
      movie: { title: 'Película futura', duration: 110, poster: 'future.jpg' },
      room: { name: 'Sala 3' },
    },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ShowtimeTimeline],
    }).compileComponents();

    fixture = TestBed.createComponent(ShowtimeTimeline);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('showtimes', showtimes);
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('groups by date with the newest day first and sorts times within each day', () => {
    const days = component.days();

    expect(days.length).toBe(2);
    expect(days[0].key).toBe(tomorrowKey);
    expect(days[0].relativeLabel).toBe('Mañana');
    expect(days[1].key).toBe(todayKey);
    expect(days[1].showtimes.map((showtime) => showtime.id)).toEqual(['early', 'late']);
    expect(component.timeOf(days[1].showtimes[0].starts_at)).toBe('20:30');
  });

  it('maps language and format labels', () => {
    expect(component.languageLabel('original')).toBe('Original');
    expect(component.languageLabel('subtitled')).toBe('Subtitulado');
    expect(component.languageLabel('dubbed')).toBe('Doblado');
    expect(component.formatOf(showtimes[0])).toBe('3D');
  });
});
