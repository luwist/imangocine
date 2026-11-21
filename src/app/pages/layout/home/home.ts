import { Component, computed, DestroyRef, effect, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SkeletonModule } from '@openng/optimus-ui/skeleton';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { Hero } from '../hero/hero';
import { MinuteToHoursPipe } from '@app/pipes';
import { CommonModule } from '@angular/common';
import { MovieService } from '@app/services';
import { normalizeText } from '@app/utils';

@Component({
  imports: [CommonModule, RouterLink, SkeletonModule, InputTextModule, Hero, MinuteToHoursPipe],
  selector: 'app-home',
  styleUrl: './home.scss',
  templateUrl: './home.html',
})
export class Home implements OnInit {
  topMovies = signal<any[]>([]);
  movies = signal<any[]>([]);
  loading = signal<boolean>(true);
  searchTerm = signal('');

  readonly skeletonItems = Array.from({ length: 12 });

  readonly movieSections = computed(() => {
    const term = normalizeText(this.searchTerm().trim());
    const movies = term
      ? this.movies().filter((movie) =>
          [
            movie.title,
            movie.synopsis,
            ...(movie.genres ?? []).map((genre: any) => genre.name),
          ].some((value) => normalizeText(value ?? '').includes(term)),
        )
      : this.movies();

    return [
      {
        key: 'SHOWING_NOW',
        title: 'Películas en cartelera',
        movies: movies.filter((movie) => movie.status === 'SHOWING_NOW'),
      },
      {
        key: 'PRESALE',
        title: 'Películas en preventa',
        movies: movies.filter((movie) => movie.status === 'PRESALE'),
      },
      {
        key: 'COMING_SOON',
        title: 'Próximos estrenos',
        movies: movies.filter((movie) => movie.status === 'COMING_SOON'),
      },
    ];
  });

  readonly hasResults = computed(() =>
    this.movieSections().some((section) => section.movies.length > 0),
  );

  private _movieService = inject(MovieService);
  private _destroyRef = inject(DestroyRef);

  constructor() {
    effect(() => {
      document.body.classList.toggle('is-locked', this.loading());
    });

    this._destroyRef.onDestroy(() => {
      document.body.classList.remove('is-locked');
    });
  }

  onSearchChange(value: string) {
    this.searchTerm.set(value);
  }

  clearSearch() {
    this.searchTerm.set('');
  }

  async ngOnInit() {
    try {
      const movies = await this._movieService.getMovies();
      const topMovies = await this._movieService.getTopSelling();

      console.log(movies);

      this.topMovies.set(topMovies);
      this.movies.set(movies);
    } finally {
      this.loading.set(false);
    }
  }
}
