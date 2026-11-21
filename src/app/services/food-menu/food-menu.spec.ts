import { TestBed } from '@angular/core/testing';
import { FoodMenu } from './food-menu';

describe('FoodMenu', () => {
  let service: FoodMenu;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(FoodMenu);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
