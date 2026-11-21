import { TestBed } from '@angular/core/testing';
import { SeatHoldRepository } from './seat-hold.repository';

describe('SeatHoldRepository', () => {
  let service: SeatHoldRepository;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(SeatHoldRepository);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
