import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { EUserRole } from '@app/enums';
import { AuthService, Loyalty } from '@app/services';
import { PopoverModule } from '@openng/optimus-ui/popover';

@Component({
  imports: [PopoverModule, RouterLink],
  selector: 'app-user-menu',
  styleUrl: './user-menu.scss',
  templateUrl: './user-menu.html',
})
export class UserMenu {
  private readonly auth = inject(AuthService);
  private readonly loyalty = inject(Loyalty);
  private readonly router = inject(Router);

  user = input<any | null>(null);
  points = signal<number | null>(null);
  rewards = signal<any[]>([]);
  showRewards = signal(false);
  redeemingId = signal<string | null>(null);

  isAdmin = computed(() => {
    const user = this.user();

    return user?.role === EUserRole.Admin || user?.user_metadata?.['role'] === EUserRole.Admin;
  });

  get isAdminArea(): boolean {
    return this.router.url.startsWith('/admin');
  }

  isEmployee = computed(() => {
    const user = this.user();

    return (
      user?.role === EUserRole.Employee || user?.user_metadata?.['role'] === EUserRole.Employee
    );
  });

  get isEmployeeArea(): boolean {
    return this.router.url.startsWith('/employee');
  }

  constructor() {
    effect(() => {
      const user = this.user();

      if (user?.id) {
        void this.loadPoints();
      } else {
        this.points.set(null);
        this.rewards.set([]);
        this.showRewards.set(false);
      }
    });
  }

  async loadPoints(): Promise<void> {
    const user = this.user();

    if (!user?.id) return;

    try {
      this.points.set(await this.loyalty.getBalance(user.id));
    } catch {
      this.points.set(0);
    }
  }

  async toggleRewards(): Promise<void> {
    const next = !this.showRewards();
    this.showRewards.set(next);

    if (next && this.rewards().length === 0) {
      try {
        this.rewards.set(await this.loyalty.getRewards());
      } catch {
        this.rewards.set([]);
      }
    }
  }

  async redeem(reward: any): Promise<void> {
    const user = this.user();

    if (!user?.id || this.redeemingId()) return;

    this.redeemingId.set(reward.id);

    try {
      await this.loyalty.redeemReward(user.id, reward);
      await this.loadPoints();
    } catch {
      // noop
    } finally {
      this.redeemingId.set(null);
    }
  }

  protected logout(popover: any): void {
    popover.hide();

    this.auth.logout();

    this.router.navigate(['/']);
  }
}
