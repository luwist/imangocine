import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Drawer } from '@openng/optimus-ui/drawer';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { TextareaModule } from '@openng/optimus-ui/textarea';
import { SelectModule } from '@openng/optimus-ui/select';
import { AutoCompleteModule } from '@openng/optimus-ui/autocomplete';
import { SelectButtonModule } from '@openng/optimus-ui/selectbutton';
import { InputMaskModule } from '@openng/optimus-ui/inputmask';
import { ToastModule } from '@openng/optimus-ui/toast';
import { MessageService } from '@openng/optimus-ui/api';
import { ActivityLog, MovieService, Showtime } from '@app/services';
import { toIsoDate } from '@app/utils';
import {
  dateNotBeforeValidator,
  dateRangeValidator,
  dateValidator,
  daysInRangeValidator,
  maxRangeValidator,
  notPastDateValidator,
  selectedOptionValidator,
  timeValidator,
} from '@app/validators';

const ISODOW: any = {
  Lun: 1,
  Mar: 2,
  Mié: 3,
  Jue: 4,
  Vie: 5,
  Sáb: 6,
  Dom: 7,
};

const LANGUAGE: any = {
  Original: 'original',
  Subtitulado: 'subtitled',
  Doblado: 'dubbed',
};

@Component({
  imports: [
    ReactiveFormsModule,
    Drawer,
    ButtonModule,
    InputTextModule,
    TextareaModule,
    SelectModule,
    AutoCompleteModule,
    SelectButtonModule,
    InputMaskModule,
    ToastModule,
  ],
  providers: [MessageService],
  selector: 'app-create-showtime',
  styleUrl: './create-showtime.scss',
  templateUrl: './create-showtime.html',
})
export class CreateShowtime {
  private _movieService = inject(MovieService);
  private _showtimeRepository = inject(Showtime);
  private readonly _activityLog = inject(ActivityLog);
  private readonly _messageService = inject(MessageService);

  formatOptions = ['2D', '3D', '4D', '5D'];
  languageOptions = ['Original', 'Subtitulado', 'Doblado'];
  dayOptions = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

  movies = signal<any[]>([]);
  filteredMovies = signal<any[]>([]);

  visible = signal(false);
  isLoading = signal(false);

  form = new FormGroup({
    movie: new FormControl(null, [Validators.required, selectedOptionValidator]),
    formats: new FormControl([], { nonNullable: true, validators: Validators.required }),
    languages: new FormControl([], { nonNullable: true, validators: Validators.required }),
    days: new FormControl([], { nonNullable: true, validators: Validators.required }),
    startTime: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, timeValidator],
    }),
    startDate: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, dateValidator, notPastDateValidator],
    }),
    endDate: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        dateValidator,
        dateNotBeforeValidator('startDate'),
        maxRangeValidator('startDate', 90),
        daysInRangeValidator('startDate', 'days'),
      ],
    }),
  });

  getFormControl(controlName: string) {
    return this.form.get(controlName);
  }

  async ngOnInit() {
    const data = await this._movieService.getMoviesAvailables();

    this.movies.set(data);
    this.filteredMovies.set(data);
  }

  filterMovies(event: any) {
    const query = event.query.trim().toLowerCase();

    this.filteredMovies.set(
      this.movies().filter((movie) => movie.title.toLowerCase().includes(query)),
    );
  }

  onClose(): void {
    this.visible.set(false);
  }

  onOpen() {
    this.visible.set(true);
  }

  async onCreate() {
    if (this.form.invalid) return this.form.markAllAsTouched();

    this.isLoading.set(true);

    try {
      const data = this.form.getRawValue() as any;

      console.log('CREAR FUNCION');
      console.log(data);

      const datita = await this._showtimeRepository.createShowtime({
        p_movie_id: data.movie.id,
        p_formats: data.formats,
        p_languages: data.languages.map((l: any) => LANGUAGE[l]),
        p_days: data.days.map((d: any) => ISODOW[d]),
        p_start_time: data.startTime,
        p_date_from: toIsoDate(data.startDate),
        p_date_to: toIsoDate(data.endDate),
      });

      console.log('DATITA');
      console.log(datita);

      await this._activityLog.register(
        'showtime_created',
        `Creó funciones de ${data.movie.title}.`,
        {
          movieId: data.movie.id,
          movie: data.movie.title,
          formats: data.formats,
          languages: data.languages,
          days: data.days,
          startTime: data.startTime,
          dateFrom: toIsoDate(data.startDate),
          dateTo: toIsoDate(data.endDate),
        },
      );

      this._messageService.add({
        severity: 'success',
        summary: 'Función creada',
        detail: 'La nueva función se creó correctamente.',
      });

      this.visible.set(false);

      this.form.reset();
    } catch (error: any) {
      const message =
        typeof error?.message === 'string' ? error.message : '';
      const details =
        typeof error?.details === 'string' ? error.details : '';
      const hint = typeof error?.hint === 'string' ? error.hint : '';
      const normalized = `${message} ${details} ${hint}`.toLowerCase();
      const noRoom =
        (normalized.includes('sala') || normalized.includes('room')) &&
        (normalized.includes('dispon') ||
          normalized.includes('ocup') ||
          normalized.includes('capacidad') ||
          normalized.includes('no hay') ||
          normalized.includes('available') ||
          normalized.includes('capacity') ||
          normalized.includes('llena') ||
          normalized.includes('conflict') ||
          normalized.includes('solap'));

      this._messageService.add({
        severity: 'error',
        summary: 'No se pudo crear la función',
        detail: noRoom
          ? 'No hay una sala disponible para ese formato y horario. La sala compatible ya tiene funciones programadas en ese rango.'
          : message || 'Ocurrió un error al crear la función. Intentá de nuevo.',
        life: 6000,
      });
    } finally {
      this.isLoading.set(false);
    }
  }
}
