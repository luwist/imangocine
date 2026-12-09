import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MinuteToHoursPipe } from '@app/pipes';
import { MovieService } from '@app/services';
import { ButtonModule } from '@openng/optimus-ui/button';
import { TableModule } from '@openng/optimus-ui/table';
import { SkeletonModule } from '@openng/optimus-ui/skeleton';
import { ToastModule } from '@openng/optimus-ui/toast';
import { MessageService } from '@openng/optimus-ui/api';
import { DialogModule } from '@openng/optimus-ui/dialog';

@Component({
  imports: [CommonModule, RouterLink, ButtonModule, TableModule, MinuteToHoursPipe, SkeletonModule, ToastModule, DialogModule],
  providers: [MessageService],
  selector: 'app-movies',
  styleUrl: './movies.scss',
  templateUrl: './movies.html',
})
export class Movies implements OnInit {
  private _movieService = inject(MovieService);
  private readonly _messageService = inject(MessageService);

  movies = signal<any[]>([]);
  loading = signal(true);
  skeletonRows = [1, 2, 3, 4, 5, 6];
  deleteDialogVisible = signal(false);
  deleteTarget = signal<any | null>(null);
  deleting = signal(false);

  async ngOnInit() {
    try {
      const movies = await this._movieService.getMovies();

      this.movies.set(movies);
    } finally {
      this.loading.set(false);
    }
  }

  requestDelete(movie: any): void {
    this.deleteTarget.set(movie);
    this.deleteDialogVisible.set(true);
  }

  closeDeleteDialog(): void {
    this.deleteDialogVisible.set(false);
    this.deleteTarget.set(null);
  }

  async confirmDelete(): Promise<void> {
    const movie = this.deleteTarget();
    if (!movie || this.deleting()) return;

    this.deleting.set(true);
    try {
      await this._movieService.remove(movie.id);
      this.movies.update((movies) => movies.filter((item) => item.id !== movie.id));
      this._messageService.add({
        severity: 'success',
        summary: 'Película eliminada',
        detail: `"${movie.title}" se eliminó correctamente.`,
      });
      this.closeDeleteDialog();
    } catch (error: any) {
      this._messageService.add({
        severity: 'error',
        summary: 'No se pudo eliminar la película',
        detail:
          typeof error?.message === 'string' && error.message
            ? error.message
            : 'Puede tener funciones u otros datos asociados.',
        life: 5000,
      });
    } finally {
      this.deleting.set(false);
    }
  }
}
