import { TestBed } from '@angular/core/testing';
import { EPaymentMethod } from '@app/enums';
import { CheckoutSummary } from './checkout-summary';

describe('CheckoutSummary', () => {
  let service: CheckoutSummary;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(CheckoutSummary);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('descuenta el crédito del subtotal con descuento', () => {
    service.setSeats([{ price: 100 }, { price: 50 }]);
    service.setCoupon('cupon-1', 30, 'Bienvenida');
    service.setCreditAmount(60);

    expect(service.amountBeforeCredit()).toBe(120);
    expect(service.creditUsed()).toBe(60);
    expect(service.total()).toBe(60);
  });

  it('no aplica más crédito que el monto adeudado', () => {
    service.setSeats([{ price: 40 }]);
    service.setCreditAmount(100);

    expect(service.creditUsed()).toBe(40);
    expect(service.total()).toBe(0);
  });

  it('guarda el método de pago y lo limpia al resetear', () => {
    service.setPaymentMethod(EPaymentMethod.Card);

    expect(service.paymentMethod()).toBe(EPaymentMethod.Card);

    service.reset();

    expect(service.paymentMethod()).toBeNull();
    expect(service.creditUsed()).toBe(0);
  });
});
