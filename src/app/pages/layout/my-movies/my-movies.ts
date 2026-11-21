import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService, Order, Review, Supabase } from '@app/services';
import { MinuteToHoursPipe } from '@app/pipes';

interface MovieHistoryItem {
  id: string;
  movieId: string;
  title: string;
  slug: string;
  poster: string | null;
  duration: number | null;
  watchedAt: string;
  room: string | null;
  seatCodes: string[];
  rating: number;
}

@Component({
  imports: [CommonModule, RouterLink, MinuteToHoursPipe],
  selector: 'app-my-movies',
  styleUrl: './my-movies.scss',
  templateUrl: './my-movies.html',
})
export class MyMovies {
  private readonly _authService = inject(AuthService);
  private readonly _orderService = inject(Order);
  private readonly _reviewService = inject(Review);
  private readonly _supabaseService = inject(Supabase);
  private readonly _destroyRef = inject(DestroyRef);

  history = signal<MovieHistoryItem[]>([]);
  loading = signal(true);
  error = signal(false);

  async ngOnInit(): Promise<void> {
    await this._loadHistory();

    const { data } = this._supabaseService.authChanges((event, session) => {
      if (event === 'SIGNED_OUT' || !session || session.user.is_anonymous) {
        this.history.set([]);
        this.loading.set(false);
        return;
      }
      if (event === 'INITIAL_SESSION' || event === 'SIGNED_IN' || event === 'USER_UPDATED') {
        void this._loadHistory();
      }
    });

    this._destroyRef.onDestroy(() => data.subscription.unsubscribe());
  }

  private async _loadHistory(): Promise<void> {
    this.loading.set(true);
    this.error.set(false);

    try {
      const user = await this._authService.getCurrentProfile();

      if (!user?.id) {
        this.history.set([]);
        return;
      }

      const [orders, reviews] = await Promise.all([
        this._orderService.getListByUserId(user.id),
        this._reviewService.getListByUserId(user.id),
      ]);

      const reviewsByMovie = new Map<string, any>();
      for (const review of reviews) {
        reviewsByMovie.set(review.movie_id, review);
      }

      const items: MovieHistoryItem[] = orders
        .filter((order: any) => order.status !== 'cancelled')
        .flatMap((order: any) => {
          const movie = order.showtimes?.movies;

          if (!movie?.id || !movie?.slug) return [];

          const review = reviewsByMovie.get(movie.id);

          return [
            {
              id: order.id,
              movieId: movie.id,
              title: movie.title ?? 'Película sin título',
              slug: movie.slug,
              poster: movie.poster ?? null,
              duration: movie.duration ?? null,
              watchedAt: order.showtimes?.starts_at ?? order.created_at,
              room: order.showtimes?.rooms?.name ?? null,
              seatCodes: Array.isArray(order.tickets)
                ? order.tickets.map((ticket: any) => ticket.seat_code).filter(Boolean)
                : [],
              rating: review?.rating ?? 0,
            },
          ];
        });

      items.sort((a, b) => new Date(b.watchedAt).getTime() - new Date(a.watchedAt).getTime());

      this.history.set(items);
    } catch {
      this.history.set([]);
      this.error.set(true);
    } finally {
      this.loading.set(false);
    }
  }
}
