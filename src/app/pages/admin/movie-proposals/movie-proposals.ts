import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MessageService } from '@openng/optimus-ui/api';
import { ButtonModule } from '@openng/optimus-ui/button';
import { SkeletonModule } from '@openng/optimus-ui/skeleton';
import { TableModule } from '@openng/optimus-ui/table';
import { ToastModule } from '@openng/optimus-ui/toast';
import { MovieProposalDTO, MovieProposalReviewStatus } from '@app/dto';
import { MovieProposal } from '@app/services';

@Component({
  imports: [CommonModule, TableModule, SkeletonModule, ButtonModule, ToastModule],
  providers: [MessageService],
  selector: 'app-movie-proposals',
  styleUrl: './movie-proposals.scss',
  templateUrl: './movie-proposals.html',
})
export class MovieProposals {
  private readonly _proposalService = inject(MovieProposal);
  private readonly _router = inject(Router);
  private readonly _messageService = inject(MessageService);

  readonly proposals = signal<MovieProposalDTO[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly reviewingId = signal<string | null>(null);
  readonly skeletonRows = [1, 2, 3, 4, 5, 6];
  readonly rows = computed<(MovieProposalDTO | number)[]>(() =>
    this.loading() ? this.skeletonRows : this.proposals(),
  );
  readonly pendingCount = computed(
    () => this.proposals().filter((proposal) => proposal.status === 'pending').length,
  );

  async ngOnInit() {
    await this._load();
  }

  statusLabel(status: string): string {
    switch (status) {
      case 'pending':
        return 'Pendiente';
      case 'accepted':
        return 'Aceptada';
      case 'rejected':
        return 'Rechazada';
      default:
        return status;
    }
  }

  proposerName(proposal: MovieProposalDTO): string {
    const user = proposal.user;
    const fullName = [user?.first_name, user?.last_name].filter(Boolean).join(' ');

    return fullName || user?.email || 'Cliente';
  }

  async review(proposal: MovieProposalDTO, status: boolean) {
    this.reviewingId.set(proposal.id);
    this.error.set(null);

    try {
      const updated = await this._proposalService.review(proposal.id, status);

      this.proposals.update((items) =>
        items.map((item) =>
          item.id === updated.id ? { ...item, ...updated, user: item.user } : item,
        ),
      );

      this._messageService.add({
        severity: 'success',
        summary: status === true ? 'Propuesta aceptada' : 'Propuesta rechazada',
        detail: status
          ? 'Completamos el formulario de creación con los datos enviados.'
          : 'La propuesta fue marcada como rechazada.',
      });

      if (status) {
        await this._router.navigate(['/admin', 'movies', 'create'], {
          queryParams: { proposal: updated.id },
        });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'No se pudo revisar la propuesta.';

      this.error.set(message);
      this._messageService.add({
        severity: 'error',
        summary: 'Error',
        detail: message,
      });
    } finally {
      this.reviewingId.set(null);
    }
  }

  private async _load() {
    try {
      this.proposals.set(await this._proposalService.getList());
    } catch {
      this.error.set('No se pudieron cargar las propuestas. Intentá de nuevo.');
    } finally {
      this.loading.set(false);
    }
  }
}
