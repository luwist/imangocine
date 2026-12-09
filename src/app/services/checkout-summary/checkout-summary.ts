import { computed, Service, signal } from '@angular/core';
import { EPaymentMethod } from '@app/enums';

@Service()
export class CheckoutSummary {
  readonly maxFoodItems = 5;

  private readonly _state = signal<any>({
    seats: [],
    food: [],
    creditAmount: 0,
    paymentMethod: null,
    pointsDiscount: 0,
    redeemedTicketReward: null,
    redeemedFoodRewards: [],
  });

  readonly state = this._state.asReadonly();

  readonly seats = computed<any[]>(() => this._state().seats ?? []);
  readonly food = computed<any[]>(() => this._state().food ?? []);

  readonly totalFoodUnits = computed(() =>
    this.food().reduce((acc, item) => acc + item.quantity, 0),
  );

  readonly ticketsSubtotal = computed(() =>
    this.seats().reduce((acc, seat) => acc + seat.price, 0),
  );

  readonly foodSubtotal = computed(() =>
    this.food().reduce((acc, item) => acc + item.combo.price * item.quantity, 0),
  );

  readonly subtotal = computed(() => this.ticketsSubtotal() + this.foodSubtotal());
  readonly discountAmount = computed(() => this._state().discountAmount ?? 0);
  readonly couponId = computed(() => this._state().couponId ?? null);
  readonly couponName = computed(() => this._state().couponName ?? null);
  readonly redeemedTicketReward = computed(() => this._state().redeemedTicketReward ?? null);
  readonly redeemedFoodRewards = computed<any[]>(() =>
    this.food()
      .filter((item) => item.combo?.isReward && item.combo?.rewardId)
      .flatMap((item) =>
        Array.from({ length: item.quantity }, () => ({
          reward_id: item.combo.rewardId,
          product_id: item.combo.productId ?? item.combo.id,
          name: item.combo.name,
          points_cost: Number(item.combo.pointsCost ?? 0),
        })),
      ),
  );
  readonly pointsDiscount = computed(() => {
    const reward = this.redeemedTicketReward();
    if (!reward || !this.seats().length) return 0;
    return Math.min(...this.seats().map((seat) => Number(seat.price ?? 0)));
  });
  readonly pointsSpent = computed(() => {
    const ticket = this.redeemedTicketReward();
    const ticketCost = ticket ? Number(ticket.points_cost ?? 0) : 0;
    const foodCost = this.redeemedFoodRewards().reduce((acc, item) => acc + Number(item.points_cost ?? 0), 0);
    return ticketCost + foodCost;
  });
  readonly amountBeforeCredit = computed(() =>
    Math.max(this.subtotal() - this.discountAmount() - this.pointsDiscount(), 0),
  );
  readonly creditUsed = computed(() =>
    Math.min(Math.max(Number(this._state().creditAmount ?? 0), 0), this.amountBeforeCredit()),
  );
  readonly total = computed(() => this.amountBeforeCredit() - this.creditUsed());
  readonly paymentMethod = computed<EPaymentMethod | null>(
    () => this._state().paymentMethod ?? null,
  );

  get snapshot() {
    return this._state();
  }

  setUserId(userId: any): void {
    this.patch({ userId });
  }

  setMovie(movie: any): void {
    this.patch({ movie });
  }

  setShowtime(showtime: any): void {
    this.patch({ showtime });
  }

  setSeats(seats: any[]): void {
    const ticketReward = this._state().redeemedTicketReward;
    const valid = ticketReward && seats?.length ? ticketReward : null;
    this.patch({ seats, redeemedTicketReward: valid });
  }

  setCoupon(couponId: string | null, discountAmount: number, couponName: string | null): void {
    this.patch({ couponId, discountAmount, couponName });
  }

  setCreditAmount(amount: number): void {
    this.patch({ creditAmount: Number.isFinite(amount) ? Math.max(amount, 0) : 0 });
  }

  setPaymentMethod(method: EPaymentMethod | null): void {
    this.patch({ paymentMethod: method });
  }

  applyTicketReward(reward: any): number {
    const discount = this._ticketDiscountFor(this.seats(), reward);
    this.patch({ redeemedTicketReward: discount > 0 ? reward : null });
    return discount;
  }

  clearTicketReward(): void {
    this.patch({ redeemedTicketReward: null });
  }

  addRedeemedFoodReward(reward: any): boolean {
    const product = reward?.products;
    if (!product) return false;
    return this.addFoodItem({
      id: `reward-${reward.id}-${product.id}`,
      type: 'product',
      productId: product.id,
      rewardId: reward.id,
      pointsCost: Number(reward.points_cost ?? 0),
      name: `${product.name} (canje)`,
      description: `Canjeado por ${reward.points_cost} pts`,
      price: 0,
      image: product.image,
      isReward: true,
    });
  }

  removeOneRedeemedFoodReward(rewardId: string): void {
    const item = this.food().find((entry) => entry.combo?.rewardId === rewardId);
    if (!item) return;
    this.changeFoodQuantity(item.combo, -1);
  }

  redeemedFoodCount(rewardId: string): number {
    return this.food()
      .filter((item) => item.combo?.rewardId === rewardId)
      .reduce((acc, item) => acc + item.quantity, 0);
  }

  reset(): void {
    this._state.set({ seats: [], food: [], creditAmount: 0, paymentMethod: null, redeemedTicketReward: null });
  }

  addFoodItem(combo: any): boolean {
    if (this.totalFoodUnits() >= this.maxFoodItems) return false;

    this.changeFoodQuantity(combo, 1);

    return true;
  }

  removeFoodItem(combo: any): void {
    this.changeFoodQuantity(combo, -1);
  }

  quantityOf(comboId: string): number {
    return this.food().find((item) => item.combo.id === comboId)?.quantity ?? 0;
  }

  private changeFoodQuantity(combo: any, delta: number): void {
    const food = this.food();
    const exists = food.some((item) => item.combo.id === combo.id);

    const updated = exists
      ? food.map((item) =>
          item.combo.id === combo.id ? { ...item, quantity: item.quantity + delta } : item,
        )
      : [...food, { combo, quantity: delta }];

    this.patch({ food: updated.filter((item) => item.quantity > 0) });
  }

  private _ticketDiscountFor(seats: any[], reward: any): number {
    if (!reward || !seats?.length) return 0;
    const cheapest = Math.min(...seats.map((seat) => Number(seat.price ?? 0)));
    return Number.isFinite(cheapest) ? cheapest : 0;
  }

  private patch(partial: any): void {
    this._state.update((state) => ({ ...state, ...partial }));
  }
}
