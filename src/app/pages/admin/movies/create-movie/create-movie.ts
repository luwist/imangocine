import { Component, inject, OnInit, signal } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { TextareaModule } from '@openng/optimus-ui/textarea';
import { SelectButtonModule } from '@openng/optimus-ui/selectbutton';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { PosterUpload } from '@app/components';
import { Genre, MovieProposalDTO, MovieRequestDTO } from '@app/dto';
import { GenreService, MovieProposal, MovieService } from '@app/services';
import { InputMaskModule } from '@openng/optimus-ui/inputmask';
import { ToastModule } from '@openng/optimus-ui/toast';
import { MessageService } from '@openng/optimus-ui/api';
import { ActivatedRoute, Router } from '@angular/router';
import { dateValidator } from '@app/validators';

@Component({
  imports: [
    ReactiveFormsModule,
    ButtonModule,
    InputTextModule,
    TextareaModule,
    SelectButtonModule,
    PosterUpload,
    InputMaskModule,
    ToastModule,
  ],
  providers: [MessageService],
  selector: 'app-create-movie',
  styleUrl: './create-movie.scss',
  templateUrl: './create-movie.html',
})
export class CreateMovie implements OnInit {
  private _router = inject(Router);
  private readonly _route = inject(ActivatedRoute);

  private _genreService = inject(GenreService);

  private _movieService = inject(MovieService);

  private readonly _proposalService = inject(MovieProposal);

  private readonly _messageService = inject(MessageService);

  readonly ageRatingOptions = [
    { label: 'ATP', value: 0 },
    { label: '+13', value: 13 },
    { label: '+18', value: 18 },
  ];

  readonly releaseTypeOptions = [
    { label: 'Próximo estreno', value: false },
    { label: 'Preventa', value: true },
  ];

  genres = signal<Genre[]>([]);
  proposal = signal<MovieProposalDTO | null>(null);

  submitting = signal(false);

  error = signal<string | null>(null);

  form = new FormGroup(
    {
      poster: new FormControl<File | null>(null, Validators.required),
      backdrop: new FormControl<File | null>(null),
      title: new FormControl<string>('', { nonNullable: true, validators: Validators.required }),
      synopsis: new FormControl<string>('', { nonNullable: true, validators: Validators.required }),
      duration: new FormControl<number | null>(null, Validators.required),
      released: new FormControl<string>('', {
        nonNullable: true,
        validators: [Validators.required, dateValidator],
      }),
      ageRating: new FormControl<number>(0, {
        nonNullable: true,
        validators: Validators.required,
      }),
      genres: new FormControl<string[]>([], {
        nonNullable: true,
        validators: Validators.required,
      }),
      presaleEnabled: new FormControl<boolean>(false, { nonNullable: true }),
      presalePrice: new FormControl<number | null>(null),
    },
    {
      validators: (group) => {
        const presaleEnabled = group.get('presaleEnabled')?.value;
        const presalePrice = group.get('presalePrice')?.value;

        if (!presaleEnabled) return null;

        const invalidPrice =
          presalePrice === null || Number.isNaN(Number(presalePrice)) || Number(presalePrice) <= 0;

        return invalidPrice ? { presalePriceRequired: true } : null;
      },
    },
  );

  async ngOnInit() {
    this.genres.set(await this._genreService.getList());

    const proposalId = this._route.snapshot.queryParamMap.get('proposal');

    if (!proposalId) return;

    try {
      const proposal = await this._proposalService.getById(proposalId);

      this.proposal.set(proposal);

      if (proposal) {
        this.form.patchValue({
          title: proposal.title,
          synopsis: proposal.descripcion,
        });
      }
    } catch {
      this.error.set(
        'No se pudo cargar la propuesta aceptada. Podés completar el formulario manualmente.',
      );
    }
  }

  isGenreSelected(id: string) {
    return this.form.controls.genres.value.includes(id);
  }

  toggleGenre(id: string) {
    const control = this.form.controls.genres;
    const current = control.value;

    control.setValue(
      current.includes(id) ? current.filter((genreId) => genreId !== id) : [...current, id],
    );

    control.markAsTouched();
  }

  getFormControl(controlName: string) {
    return this.form.get(controlName);
  }

  onPosterSelected(file: File | null) {
    this.form.controls.poster.setValue(file);
  }

  onBackdropSelected(file: File | null) {
    this.form.controls.backdrop.setValue(file);
  }

  async onCreate() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.error.set(null);

    try {
      await this._movieService.add(this._buildRequest());

      this._messageService.add({
        severity: 'success',
        summary: 'Película creada',
        detail: 'La película se creó correctamente.',
      });

      await this._router.navigate(['admin', 'movies']);
    } catch {
      this.error.set('No se pudo crear la película. Intentá de nuevo.');

      this._messageService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'No se pudo crear la película. Intentá de nuevo.',
      });
    } finally {
      this.submitting.set(false);
    }
  }

  private _buildRequest(): MovieRequestDTO {
    const {
      poster,
      backdrop,
      title,
      synopsis,
      duration,
      released,
      ageRating,
      genres,
      presaleEnabled,
      presalePrice,
    } = this.form.getRawValue();

    return {
      title,
      synopsis,
      poster: poster!,
      backdrop,
      duration: String(duration),
      released,
      ageRating: String(ageRating),
      genres,
      presaleEnabled,
      presalePrice: presaleEnabled ? Number(presalePrice) : null,
    };
  }
}
