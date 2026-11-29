import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideCharts, withDefaultRegisterables } from 'ng2-charts';
import { DashboardReport, Report, ReportExport } from '@app/services';
import { Dashboard } from './dashboard';

const report: DashboardReport = {
  billing: [
    {
      id: 'order-1',
      code: 'IM-001',
      createdAt: '2026-11-20T18:30:00.000Z',
      movie: 'Película de prueba',
      room: 'Sala 1',
      tickets: 2,
      subtotal: 2000,
      discount: 0,
      total: 2000,
    },
  ],
  weeklyMovies: [
    {
      period: '2026-11-16',
      label: 'Semana del 16/11',
      movie: 'Película de prueba',
      tickets: 2,
    },
  ],
  monthlyMovies: [
    { period: '2026-11', label: 'Noviembre 2026', movie: 'Película de prueba', tickets: 2 },
  ],
  candy: [{ name: 'Popodas', units: 5, revenue: 2500 }],
  summary: { billing: 2000, orders: 1, tickets: 2, candyUnits: 5, averageOrder: 2000 },
};

describe('Dashboard', () => {
  let component: Dashboard;
  let fixture: ComponentFixture<Dashboard>;
  let reportService: { getDashboard: ReturnType<typeof vi.fn> };
  let reportExport: { toPdf: ReturnType<typeof vi.fn>; toExcel: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    reportService = { getDashboard: vi.fn().mockResolvedValue(report) };
    reportExport = { toPdf: vi.fn(), toExcel: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [Dashboard],
      providers: [
        provideCharts(withDefaultRegisterables()),
        { provide: Report, useValue: reportService },
        { provide: ReportExport, useValue: reportExport },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Dashboard);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('loads the dashboard report and builds the charts', () => {
    expect(reportService.getDashboard).toHaveBeenCalledTimes(1);
    expect(component.weeklyChartData().datasets?.[0].data).toEqual([2]);
    expect(component.monthlyChartData().labels).toEqual(['Noviembre 2026']);
    expect(component.topCandy()?.name).toBe('Popodas');
  });

  it('exports the loaded report to PDF and Excel', async () => {
    await component.exportPdf();
    await component.exportExcel();

    expect(reportExport.toPdf).toHaveBeenCalledTimes(1);
    expect(reportExport.toExcel).toHaveBeenCalledTimes(1);
  });
});
