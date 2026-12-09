import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { AuthService, CandyBar, CheckoutSummary, Loyalty } from '@app/services';
import { FoodCard } from './food-card/food-card';
import { FoodCardSkeleton } from './food-card-skeleton/food-card-skeleton';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { MessageService } from '@openng/optimus-ui/api';
import { Toast } from '@openng/optimus-ui/toast';

@Component({
  imports: [CommonModule, FoodCard, FoodCardSkeleton, Skeleton, Toast],
  selector: 'app-food-step',
  styleUrl: './food-step.scss',
  templateUrl: './food-step.html',
  providers: [MessageService],
})
export class FoodStep {
  menu = signal<any[]>([]);
  loading = signal<boolean>(true);
  points = signal<number>(0);
  rewards = signal<any[]>([]);

  private readonly _messageService = inject(MessageService);
  private _candyBarService = inject(CandyBar);
  private readonly _authService = inject(AuthService);
  private readonly _loyaltyService = inject(Loyalty);
  private readonly _checkoutSummary = inject(CheckoutSummary);

  readonly skeletonItems = Array.from({ length: 12 });
  readonly foodRewards = computed(() => this.rewards().filter((r) => r.products && (r.type === 'product' || r.product_id)));
  readonly ticketRewards = computed(() => this.rewards().filter((r) => r.type === 'ticket' || (!r.product_id && !r.products)));

  readonly pointsAvailable = computed(() => {
    const spent = this._checkoutSummary.pointsSpent();
    return Math.max(0, this.points() - spent);
  });

  quantityOf(id: string): number {
    return this._checkoutSummary.quantityOf(id);
  }

  increase(combo: any): void {
    const added = this._checkoutSummary.addFoodItem(combo);

    if (!added) {
      this._messageService.add({
        detail: `Solo podés sumar hasta ${this._checkoutSummary.maxFoodItems} productos por pedido`,
      });
    }
  }

  decrease(combo: any): void {
    this._checkoutSummary.removeFoodItem(combo);
  }

  rewardQty(reward: any): number {
    return this._checkoutSummary.redeemedFoodCount(reward.id);
  }

  canRedeemReward(reward: any): boolean {
    return this.pointsAvailable() >= Number(reward.points_cost ?? 0);
  }

  redeemFoodReward(reward: any): void {
    if (!this.canRedeemReward(reward)) {
      this._messageService.add({ severity: 'warn', summary: 'Puntos insuficientes', detail: 'No te alcanzan los puntos para este canje.' });
      return;
    }
    const added = this._checkoutSummary.addRedeemedFoodReward(reward);
    if (!added) {
      this._messageService.add({ severity: 'warn', summary: 'No se pudo canjear', detail: 'No se pudo agregar el producto del canje.' });
    }
  }

  removeFoodReward(reward: any): void {
    this._checkoutSummary.removeOneRedeemedFoodReward(reward.id);
  }

  async ngOnInit() {
    const [candyBar, profile] = await Promise.all([
      this._candyBarService.getFoodMenu(),
      this._authService.getCurrentProfile(),
    ]);

    this.menu.set(candyBar);

    if (profile?.id) {
      const [points, rewards] = await Promise.all([
        this._loyaltyService.getBalance(profile.id).catch(() => 0),
        this._loyaltyService.getRewards().catch(() => []),
      ]);
      this.points.set(points);
      this.rewards.set(rewards);
    }

    this.loading.set(false);
  }
}
