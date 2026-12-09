import { inject, Service } from '@angular/core';
import { MovieRequestDTO, MovieResponseDTO } from '@app/dto';
import { MovieGenreRepository, MovieRepository } from '@app/repositories';
import { MovieGenre } from '@app/models';
import { Storage } from '../storage';
import { MovieMapper } from '@app/mappers/movie.mapper';

@Service()
export class MovieService {
  private _storageService = inject(Storage);

  private _movieRepository = inject(MovieRepository);

  private _movieGenreRepository = inject(MovieGenreRepository);

  async getMovies(): Promise<MovieResponseDTO[]> {
    return this._movieRepository.getList();
  }

  async getMoviesAvailables(): Promise<any[]> {
    return this._movieRepository.getSchedulable();
  }

  async getTopSelling(limit = 3): Promise<MovieResponseDTO[]> {
    return this._movieRepository.getTopSelling(limit);
  }

  async getBySlug(slug: string): Promise<MovieResponseDTO | null> {
    return this._movieRepository.getBySlug(slug);
  }

  async getById(id: string): Promise<MovieResponseDTO | null> {
    return this._movieRepository.getById(id);
  }

  async add(request: MovieRequestDTO): Promise<MovieResponseDTO> {
    const [poster, backdrop] = await Promise.all([
      this._storageService.uploadImage(request.poster),
      request.backdrop ? this._storageService.uploadImage(request.backdrop) : Promise.resolve(null),
    ]);

    const movie = MovieMapper.toModel(request, poster, backdrop);

    const created = await this._movieRepository.add(movie);

    await this._addGenres(created.id, request.genres);

    return MovieMapper.toDto(created);
  }

  async remove(id: string): Promise<void> {
    await this._movieGenreRepository.removeByMovieId(id);
    await this._movieRepository.remove(id);
  }

  private async _addGenres(movieId: string, genreIds: string[]): Promise<void> {
    if (!genreIds.length) return;

    const movieGenres = genreIds.map((genreId) => new MovieGenre(movieId, genreId));

    await this._movieGenreRepository.add(movieGenres);
  }
}
