import { TestBed } from '@angular/core/testing';
import { AuthService, Order } from '@app/services';
import { Scan } from './scan';

describe('Scan', () => {
  const validateByCode = vi.fn(async (code: string) => ({
    status: 'validated' as const,
    order: { id: 'order-1', code, total: 100 },
  }));

  beforeEach(async () => {
    validateByCode.mockClear();

    await TestBed.configureTestingModule({
      imports: [Scan],
      providers: [
        { provide: Order, useValue: { validateByCode } },
        { provide: AuthService, useValue: { getCurrentProfile: vi.fn(async () => ({ id: 'emp-1' })) } },
      ],
    }).compileComponents();
  });

  it('validates a manual code with the selected mode and logged employee', async () => {
    const fixture = TestBed.createComponent(Scan);
    const component = fixture.componentInstance;

    component.setMode('candy');
    component.manualCode.set('  IMG-123  ');

    await component.validateManual();

    expect(validateByCode).toHaveBeenCalledWith('IMG-123', 'candy', 'emp-1');
    expect(component.result()?.status).toBe('validated');
    expect(component.manualCode()).toBe('');
  });

  it('ignores empty manual codes', async () => {
    const fixture = TestBed.createComponent(Scan);
    const component = fixture.componentInstance;

    component.manualCode.set('   ');

    await component.validateManual();

    expect(validateByCode).not.toHaveBeenCalled();
  });
});
