import { CommonModule } from '@angular/common';
import { Component, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SkeletonModule } from '@openng/optimus-ui/skeleton';
import { MinuteToHoursPipe } from '@app/pipes';
import { PushNotificationService } from '@app/services';

export interface HeroMovie {
  slug: string;
  title: string;
  synopsis: string;
  poster: string;
  backdrop?: string | null;
  age_restriction: number;
  rating?: number | null;
}

const AUTOPLAY_MS = 3600;
const AGE_LABELS: Record<number, string> = { 0: 'ATP', 13: '+13', 18: '+18' };

@Component({
  imports: [CommonModule, RouterLink, MinuteToHoursPipe, SkeletonModule],
  selector: 'app-hero',
  styleUrl: './hero.scss',
  templateUrl: './hero.html',
})
export class Hero {
  movies = input<any[]>([]);
  loading = input(false);

  current = signal(0);
  paused = signal(false);

  constructor() {
    effect((onCleanup) => {
      const total = this.movies().length;

      if (this.paused() || total < 2) return;

      const id = setInterval(() => this.next(), AUTOPLAY_MS);

      onCleanup(() => clearInterval(id));
    });
  }

  next() {
    this.goTo(this.current() + 1);
  }

  prev() {
    this.goTo(this.current() - 1);
  }

  goTo(index: number) {
    const total = this.movies().length;

    if (!total) return;

    this.current.set((index + total) % total);
  }

  ageLabel(value: number): string {
    return AGE_LABELS[value] ?? '';
  }

  ageClass(value: number): string {
    return `hero__age--${value}`;
  }

  displayNumber(value: number): string {
    return value < 10 ? `0${value}` : `${value}`;
  }

  genresLabel(movie: any): string {
    return (movie?.genres ?? []).map((genre: any) => genre.name).join(' / ');
  }

  backgroundOf(movie: any): string {
    return movie?.backdrop || movie?.poster || '';
  }

  private readonly pushNotifications = inject(PushNotificationService);

  async enableNotifications(): Promise<void> {
    try {
      await this.pushNotifications.enable();
    } catch (error) {
      console.error('Failed to enable notifications', error);
    }
  }
}
