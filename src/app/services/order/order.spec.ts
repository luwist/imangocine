import { TestBed } from '@angular/core/testing';
import { Order } from './order';

describe('Order', () => {
  let service: Order;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(Order);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  const buildOrder = (startsAt: Date, overrides: Record<string, unknown> = {}) => ({
    id: 'order-1',
    status: 'paid',
    showtimes: { starts_at: startsAt.toISOString() },
    ...overrides,
  });

  it('permite cancelar con más de dos horas de anticipación', () => {
    const order = buildOrder(new Date(Date.now() + 3 * 60 * 60 * 1000));

    expect(service.cancellationBlocker(order)).toBeNull();
    expect(service.canCancel(order)).toBe(true);
  });

  it('bloquea la cancelación dentro de las dos horas previas', () => {
    const order = buildOrder(new Date(Date.now() + 90 * 60 * 1000));

    expect(service.cancellationBlocker(order)).toContain('2 horas');
    expect(service.canCancel(order)).toBe(false);
  });

  it('bloquea la cancelación de compras ya canceladas o utilizadas', () => {
    const startsAt = new Date(Date.now() + 3 * 60 * 60 * 1000);

    expect(service.cancellationBlocker(buildOrder(startsAt, { status: 'cancelled' }))).toContain(
      'ya fue cancelada',
    );
    expect(
      service.cancellationBlocker(
        buildOrder(startsAt, { tickets_validated_at: new Date().toISOString() }),
      ),
    ).toContain('ya fue utilizada');
  });
});
