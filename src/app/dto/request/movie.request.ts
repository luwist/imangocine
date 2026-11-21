export interface MovieRequestDTO {
  title: string;
  poster: File;
  synopsis: string;
  duration: string;
  released: string;
  ageRating: string;
  genres: string[];
  presaleEnabled: boolean;
  presalePrice: number | null;
}
