export class Movie {
  constructor(
    public title: string,
    public synopsis: string,
    public poster: string,
    public backdrop: string | null,
    public duration: number,
    public age_restriction: number,
    public released: Date,
    public slug: string,
    public presale_enabled: boolean,
    public presale_price: number | null,
  ) {}
}
