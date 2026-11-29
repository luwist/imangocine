import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { TextareaModule } from '@openng/optimus-ui/textarea';
import { MovieProposalDTO } from '@app/dto';
import { AuthService, MovieProposal } from '@app/services';

@Component({
  imports: [CommonModule, ReactiveFormsModule, ButtonModule, InputTextModule, TextareaModule],
  selector: 'app-propose-movie',
  styleUrl: './propose-movie.scss',
  templateUrl: './propose-movie.html',
})
export class ProposeMovie {
  private readonly _authService = inject(AuthService);
  private readonly _proposalService = inject(MovieProposal);

  readonly currentUser = signal<any | null>(null);
  readonly pending = signal<MovieProposalDTO | null>(null);
  readonly proposals = signal<MovieProposalDTO[]>([]);
  readonly loading = signal(true);
  readonly submitting = signal(false);
  readonly success = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly canSubmit = computed(() => !!this.currentUser() && !this.pending());

  readonly form = new FormGroup({
    title: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(120)],
    }),
    descripcion: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(1000)],
    }),
    reason: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(1000)],
    }),
  });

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

  async onSubmit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const user = this.currentUser();

    if (!user || this.pending()) return;

    this.submitting.set(true);
    this.success.set(null);
    this.error.set(null);

    const { title, descripcion, reason } = this.form.getRawValue();

    try {
      const created = await this._proposalService.add({
        user_id: user.id,
        title: title.trim(),
        description: descripcion.trim(),
        reason: reason.trim(),
      });

      this.pending.set(created);
      this.proposals.update((items) => [created, ...items]);
      this.form.reset();
      this.success.set('¡Gracias! Tu propuesta fue enviada y está pendiente de revisión.');
    } catch (error) {
      this.error.set(
        error instanceof Error
          ? error.message
          : 'No se pudo enviar la propuesta. Intentá de nuevo.',
      );
    } finally {
      this.submitting.set(false);
    }
  }

  private async _load() {
    try {
      const profile = await this._authService.getCurrentProfile();

      this.currentUser.set(profile);

      if (!profile) return;

      const [pending, proposals] = await Promise.all([
        this._proposalService.getPendingByUserId(profile.id),
        this._proposalService.getListByUserId(profile.id),
      ]);

      this.pending.set(pending);
      this.proposals.set(proposals);
    } catch {
      this.error.set('No se pudieron cargar tus propuestas. Intentá de nuevo.');
    } finally {
      this.loading.set(false);
    }
  }
}
