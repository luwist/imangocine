import { CommonModule, DatePipe, NgClass } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ShowtimeRepository } from '@app/repositories';
import { CheckoutSummary, Showtime } from '@app/services';

@Component({
  imports: [CommonModule, NgClass, DatePipe],
  selector: 'app-showtime-step',
  styleUrl: './showtime-step.scss',
  templateUrl: './showtime-step.html',
})
export class ShowtimeStep implements OnInit {
  private readonly _route = inject(ActivatedRoute);
  private readonly _showtimeService = inject(Showtime);
  private readonly _showtimeRepository = inject(ShowtimeRepository);
  private readonly _checkoutSummaryService = inject(CheckoutSummary);

  protected readonly showtimes = signal<any[]>([]);

  readonly selectedTime = signal(-1);
  readonly selectedDay = signal(-1);

  protected readonly availableDays = computed(() => {
    console.log(this._showtimeService.getAvailableDays(this.showtimes()));

    return this._showtimeService.getAvailableDays(this.showtimes());
  });

  async ngOnInit(): Promise<void> {
    const movieId = this._route.snapshot.queryParamMap.get('movie');

    if (!movieId) return;

    this.showtimes.set(await this._showtimeRepository.getByMovieId(movieId));
    // this.showtimes.set(await this._showtimeService.getUpcomingByMovieId(movieId));

    console.log(this.showtimes());

    // this.selectedDay.set(this.dateOptions()[0]?.value ?? '');
  }

  onSelectedTime(showtime: any, index: number) {
    this.selectedTime.set(index);

    console.log(showtime);

    this._checkoutSummaryService.setShowtime(showtime);
  }

  onSelectedDate(indexDate: any) {
    this.selectedDay.set(indexDate);
  }
}
