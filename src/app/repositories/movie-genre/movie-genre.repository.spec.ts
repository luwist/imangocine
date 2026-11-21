import { TestBed } from '@angular/core/testing';
import { MovieGenreRepository } from './movie-genre.repository';

describe('MovieGenreRepository', () => {
  let service: MovieGenreRepository;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(MovieGenreRepository);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
