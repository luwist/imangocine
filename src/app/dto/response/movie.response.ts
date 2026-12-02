export interface MovieResponseDTO {
  id: string;
  title: string;
  synopsis: string;
  poster: string;
  duration: number;
  age_restriction: number;
  released: Date;
  slug: string;
  is_active: boolean;
  presale_enabled: boolean;
  presale_days: number;
  presale_price: number | null;
  created_at: Date;
  backdrop: string | null;
  trailer: null | string;
  status: Status;
  genres: Genre[];
}

export interface Genre {
  id: string;
  name: string;
}

export type Status = 'COMING_SOON' | 'PRESALE' | 'SHOWING_NOW';
