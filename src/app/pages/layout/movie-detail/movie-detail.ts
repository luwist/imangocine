import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { SkeletonModule } from '@openng/optimus-ui/skeleton';
import { ButtonModule } from '@openng/optimus-ui/button';
import { CommonModule, DatePipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService, MovieService, Review } from '@app/services';
import { MinuteToHoursPipe } from '@app/pipes';

@Component({
  imports: [
    CommonModule,
    SkeletonModule,
    ButtonModule,
    DatePipe,
    MinuteToHoursPipe,
    ReactiveFormsModule,
  ],
  selector: 'app-movie-detail',
  styleUrl: './movie-detail.scss',
  templateUrl: './movie-detail.html',
})
export class MovieDetail implements OnInit {
  movie = signal<any | null>(null);
  reviews = signal<any[]>([]);
  loading = signal<boolean>(true);
  isExpanded = signal(false);
  currentUser = signal<any | null>(null);
  showReviewForm = signal(false);
  submittingReview = signal(false);
  reviewError = signal<string | null>(null);

  averageRating = computed(() => {
    const reviews = this.reviews();
    if (!reviews.length) return 0;
    const total = reviews.reduce((sum, review) => sum + (review.rating ?? 0), 0);
    return total / reviews.length;
  });

  reviewCount = computed(() => this.reviews().length);

  reviewForm = new FormGroup({
    rating: new FormControl<number>(0, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1), Validators.max(5)],
    }),
    comment: new FormControl<string>('', {
      nonNullable: true,
      validators: Validators.required,
    }),
  });

  private _route = inject(ActivatedRoute);
  private _router = inject(Router);
  private _movieService = inject(MovieService);
  private _reviewService = inject(Review);
  private _authService = inject(AuthService);

  async ngOnInit() {
    const slug = this._route.snapshot.paramMap.get('slug')!;

    const movie = await this._movieService.getBySlug(slug);

    if (!movie) {
      this.loading.set(false);
      return;
    }

    const reviews = await this._reviewService.getListByMovieId(movie.id);

    try {
      this.currentUser.set(await this._authService.getCurrentProfile());
    } catch {
      this.currentUser.set(null);
    }

    this.movie.set(movie);
    this.reviews.set(reviews);
    this.loading.set(false);
  }

  starsFor(rating: number): boolean[] {
    return Array.from({ length: 5 }, (_, i) => i < rating);
  }

  toggleSynopsis() {
    this.isExpanded.update((value) => !value);
  }

  async onBuyTicket() {
    await this._router.navigate(['checkout', 'showtime'], {
      queryParams: { movie: this.movie().id },
    });
  }

  setRating(rating: number) {
    this.reviewForm.controls.rating.setValue(rating);
    this.reviewForm.controls.rating.markAsTouched();
  }

  toggleReviewForm() {
    if (!this.currentUser()) return;

    if (this.showReviewForm()) {
      this.reviewForm.reset({ rating: 0, comment: '' });
      this.reviewError.set(null);
    }

    this.showReviewForm.update((value) => !value);
  }

  async onSubmitReview() {
    if (this.reviewForm.invalid || !this.currentUser() || !this.movie()) {
      this.reviewForm.markAllAsTouched();
      return;
    }

    const { rating, comment } = this.reviewForm.getRawValue();
    const trimmedComment = comment.trim();

    if (!trimmedComment) {
      this.reviewForm.controls.comment.setValue('');
      this.reviewForm.controls.comment.markAsTouched();
      return;
    }

    this.submittingReview.set(true);
    this.reviewError.set(null);

    try {
      console.log('CREAR EL COMMENT');

      const created = await this._reviewService.add({
        user_id: this.currentUser()!.id,
        movie_id: this.movie().id,
        rating,
        comment: trimmedComment,
      });

      console.log('SE CREO EL COMMENT');
      console.log(created);

      this.reviews.update((reviews) => [created, ...reviews]);
      this.reviewForm.reset({ rating: 0, comment: '' });
      this.showReviewForm.set(false);
    } catch {
      this.reviewError.set('No se pudo publicar la reseña. Intentá de nuevo.');
    } finally {
      this.submittingReview.set(false);
    }
  }
}
