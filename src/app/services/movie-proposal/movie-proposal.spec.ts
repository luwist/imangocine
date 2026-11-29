import { TestBed } from '@angular/core/testing';
import { MovieProposal } from './movie-proposal';

describe('MovieProposal', () => {
  let service: MovieProposal;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(MovieProposal);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
