import { TestBed } from '@angular/core/testing';
import { SeatTypePricingRepository } from './seat-type-pricing.repository';

describe('SeatTypePricingRepository', () => {
  let service: SeatTypePricingRepository;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(SeatTypePricingRepository);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
