import { MovieRequestDTO, MovieResponseDTO } from '@app/dto';
import { Movie } from '@app/models/movie.model';
import { parseDate } from '@app/utils';

export class MovieMapper {
  public static toModel(request: MovieRequestDTO, poster: string, backdrop: string | null): Movie {
    return new Movie(
      request.title,
      request.synopsis,
      poster,
      backdrop,
      Number(request.duration),
      Number(request.ageRating),
      parseDate(request.released) ?? new Date(),
      MovieMapper._toSlug(request.title),
      request.presaleEnabled,
      request.presalePrice,
    );
  }

  public static toDto(movie: MovieResponseDTO): MovieResponseDTO {
    return {
      ...movie,
      released: new Date(movie.released),
      created_at: new Date(movie.created_at),
    };
  }

  private static _toSlug(title: string): string {
    return title
      .toLowerCase()
      .replace(/ñ/g, 'n')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }
}
