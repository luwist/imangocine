export interface MovieRequestDTO {
  title: string;
  poster: File;
  backdrop: File | null;
  synopsis: string;
  duration: string;
  released: string;
  ageRating: string;
  genres: string[];
  presaleEnabled: boolean;
  presalePrice: number | null;
}
