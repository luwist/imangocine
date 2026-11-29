import { CommonModule } from '@angular/common';
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EUserRole } from '@app/enums';
import { AuthService, Credit, CreditTransaction, EyeColor, Loyalty, Supabase } from '@app/services';

@Component({
  imports: [CommonModule, RouterLink],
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
  private readonly _destroyRef = inject(DestroyRef);

  user = signal<any>(null);
  points = signal(0);
  creditBalance = signal(0);
  creditTransactions = signal<CreditTransaction[]>([]);
  eyeColors = signal<any[]>([]);
  loading = signal(true);

  readonly eyeColor = computed(() => {
    const colorId = this.user()?.eye_color_id;

    return this.eyeColors().find((color) => color.id === colorId) ?? null;
  });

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

  private async _loadProfile(): Promise<void> {
    this.loading.set(true);

    try {
      this.user.set(await this._authService.getCurrentProfile());

      const userId = this.user()?.id;
      const [points, eyeColors, creditBalance, creditTransactions] = await Promise.allSettled([
        userId ? this._loyaltyService.getBalance(userId) : Promise.resolve(0),
        this._eyeColorService.getList(),
        userId ? this._creditService.getBalance(userId) : Promise.resolve(0),
        userId ? this._creditService.getTransactions(userId) : Promise.resolve([]),
      ]);

      this.points.set(points.status === 'fulfilled' ? points.value : 0);
      this.eyeColors.set(eyeColors.status === 'fulfilled' ? eyeColors.value : []);
      this.creditBalance.set(creditBalance.status === 'fulfilled' ? creditBalance.value : 0);
      this.creditTransactions.set(
        creditTransactions.status === 'fulfilled' ? creditTransactions.value : [],
      );
    } catch {
      this.user.set(null);
      this.points.set(0);
      this.eyeColors.set([]);
      this.creditBalance.set(0);
      this.creditTransactions.set([]);
    } finally {
      this.loading.set(false);
    }
  }
}
