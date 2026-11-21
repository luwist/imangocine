import { TestBed } from '@angular/core/testing';
import { OrderItemRepository } from './order-item.repository';

describe('OrderItemRepository', () => {
  let service: OrderItemRepository;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(OrderItemRepository);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
