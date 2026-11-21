import { TestBed } from '@angular/core/testing';
import { ShowtimeRepository } from './showtime.repository';

describe('ShowtimeRepository', () => {
  let service: ShowtimeRepository;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ShowtimeRepository);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
