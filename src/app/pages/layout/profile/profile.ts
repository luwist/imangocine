import { CommonModule } from '@angular/common';
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SkeletonModule } from '@openng/optimus-ui/skeleton';
import { WaitlistEntryDTO, WaitlistStatus } from '@app/dto';
import { EUserRole } from '@app/enums';
import {
  AuthService,
  Credit,
  CreditTransaction,
  EyeColor,
  Loyalty,
  Supabase,
  Waitlist,
} from '@app/services';

@Component({
  imports: [CommonModule, RouterLink, SkeletonModule],
  selector: 'app-profile',
  styleUrl: './profile.scss',
  templateUrl: './profile.html',
})
export class Profile {
  private readonly _authService = inject(AuthService);
  private readonly _supabaseService = inject(Supabase);
  private readonly _eyeColorService = inject(EyeColor);
  private readonly _loyaltyService = inject(Loyalty);
  private readonly _creditService = inject(Credit);
  private readonly _waitlistService = inject(Waitlist);
  private readonly _destroyRef = inject(DestroyRef);

  user = signal<any>(null);
  points = signal(0);
  creditBalance = signal(0);
  creditTransactions = signal<CreditTransaction[]>([]);
  waitlistEntries = signal<WaitlistEntryDTO[]>([]);
  waitlistError = signal<string | null>(null);
  leavingId = signal<string | null>(null);
  eyeColors = signal<any[]>([]);
  loading = signal(true);

  readonly eyeColor = computed(() => {
    const colorId = this.user()?.eye_color_id;

    return this.eyeColors().find((color) => color.id === colorId) ?? null;
  });

  readonly fullName = computed(() => {
    const user = this.user();

    return user ? `${user.first_name ?? ''} ${user.last_name ?? ''}`.trim() : '';
  });

  readonly initials = computed(() =>
    this.fullName()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join(''),
  );

  readonly activeWaitlists = computed(
    () =>
      this.waitlistEntries().filter(
        (entry) => entry.status === 'notified' && !this.isWaitlistExpired(entry),
      ).length,
  );

  readonly roleLabel = computed(() => {
    switch (this.user()?.role) {
      case EUserRole.Admin:
        return 'Administrador';
      case EUserRole.Employee:
        return 'Empleado';
      case EUserRole.Customer:
        return 'Cliente';
      default:
        return '—';
    }
  });

  async ngOnInit(): Promise<void> {
    await this._loadProfile();

    const { data } = this._supabaseService.authChanges((event, session) => {
      if (event === 'SIGNED_OUT' || !session || session.user.is_anonymous) {
        this.user.set(null);
        this.points.set(0);
        this.creditBalance.set(0);
        this.creditTransactions.set([]);
        this.waitlistEntries.set([]);

        return;
      }

      if (event === 'INITIAL_SESSION' || event === 'SIGNED_IN' || event === 'USER_UPDATED') {
        void this._loadProfile();
      }
    });

    this._destroyRef.onDestroy(() => {
      data.subscription.unsubscribe();
    });
  }

  formatDate(value: unknown): string {
    if (!value) return '—';

    const datePart =
      value instanceof Date ? value.toISOString().slice(0, 10) : String(value).slice(0, 10);
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datePart);

    return match ? `${match[3]}/${match[2]}/${match[1]}` : String(value);
  }

  statusLabel(entry: WaitlistEntryDTO): string {
    if (this.isWaitlistExpired(entry)) return 'Turno vencido';

    switch (entry.status) {
      case 'waiting':
        return 'En espera';
      case 'notified':
        return 'Turno activo';
      default:
        return entry.status;
    }
  }

  isWaitlistExpired(entry: WaitlistEntryDTO): boolean {
    const startsAt = Date.parse(entry.starts_at);
    if (!Number.isNaN(startsAt) && startsAt < Date.now()) return true;

    if (entry.status !== 'notified' || !entry.expires_at) return false;

    const expiresAt = Date.parse(entry.expires_at);
    return !Number.isNaN(expiresAt) && expiresAt < Date.now();
  }

  canBuyWaitlist(entry: WaitlistEntryDTO): boolean {
    return entry.status === 'notified' && !this.isWaitlistExpired(entry);
  }

  async leaveWaitlist(entry: WaitlistEntryDTO): Promise<void> {
    this.waitlistError.set(null);
    this.leavingId.set(entry.waitlist_id);

    try {
      await this._waitlistService.leave(entry.showtime_id);
      this.waitlistEntries.update((items) =>
        items.filter((item) => item.waitlist_id !== entry.waitlist_id),
      );
    } catch (error) {
      this.waitlistError.set(
        error instanceof Error ? error.message : 'No se pudo salir de la lista de espera.',
      );
    } finally {
      this.leavingId.set(null);
    }
  }

  private async _loadProfile(): Promise<void> {
    this.loading.set(true);

    try {
      this.user.set(await this._authService.getCurrentProfile());

      const userId = this.user()?.id;
      const [points, eyeColors, creditBalance, creditTransactions, waitlists] =
        await Promise.allSettled([
          userId ? this._loyaltyService.getBalance(userId) : Promise.resolve(0),
          this._eyeColorService.getList(),
          userId ? this._creditService.getBalance(userId) : Promise.resolve(0),
          userId ? this._creditService.getTransactions(userId) : Promise.resolve([]),
          userId ? this._waitlistService.mine() : Promise.resolve([] as WaitlistEntryDTO[]),
        ]);

      this.points.set(points.status === 'fulfilled' ? points.value : 0);
      this.eyeColors.set(eyeColors.status === 'fulfilled' ? eyeColors.value : []);
      this.creditBalance.set(creditBalance.status === 'fulfilled' ? creditBalance.value : 0);
      this.creditTransactions.set(
        creditTransactions.status === 'fulfilled' ? creditTransactions.value : [],
      );
      this.waitlistEntries.set(waitlists.status === 'fulfilled' ? waitlists.value : []);
    } catch {
      this.user.set(null);
      this.points.set(0);
      this.eyeColors.set([]);
      this.creditBalance.set(0);
      this.creditTransactions.set([]);
      this.waitlistEntries.set([]);
    } finally {
      this.loading.set(false);
    }
  }
}
