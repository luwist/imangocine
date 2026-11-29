import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivityLog, ActivityLogEntry } from '@app/services';
import { Activity } from './activity';

const entries: ActivityLogEntry[] = [
  {
    id: 'log-1',
    actor_id: 'user-1',
    actor_name: 'Ana Pérez',
    action: 'showtime_created',
    description: 'Creó funciones de Interestelar.',
    metadata: { movieId: 'movie-1' },
    created_at: '2026-11-23T15:30:00.000Z',
  },
];

describe('Activity', () => {
  let component: Activity;
  let fixture: ComponentFixture<Activity>;
  let activityLog: { list: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    activityLog = { list: vi.fn().mockResolvedValue(entries) };

    await TestBed.configureTestingModule({
      imports: [Activity],
      providers: [{ provide: ActivityLog, useValue: activityLog }],
    }).compileComponents();

    fixture = TestBed.createComponent(Activity);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create and load the activity log', () => {
    expect(component).toBeTruthy();
    expect(activityLog.list).toHaveBeenCalledTimes(1);
    expect(component.entries()).toEqual(entries);
    expect(fixture.nativeElement.textContent).toContain('Ana Pérez');
    expect(fixture.nativeElement.textContent).toContain('Función creada');
  });
});
