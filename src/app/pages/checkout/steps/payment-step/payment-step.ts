import { CommonModule, formatCurrency } from '@angular/common';
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { MessageService } from '@openng/optimus-ui/api';
import { ToastModule } from '@openng/optimus-ui/toast';
import {
  AuthService,
  CheckoutNavigation,
  CheckoutSummary,
  CouponService,
  Credit,
  Loyalty,
  Order,
  SeatMapService,
  Ticket,
  Waitlist,
} from '@app/services';
import { OrderItemRepository } from '@app/repositories';
import { CouponDTO } from '@app/dto';
import { EPaymentMethod } from '@app/enums';

@Component({
  imports: [CommonModule, ReactiveFormsModule, InputTextModule, ToastModule],
  selector: 'app-payment-step',
  styleUrl: './payment-step.scss',
  templateUrl: './payment-step.html',
  providers: [MessageService],
})
export class PaymentStep {
  private readonly _router = inject(Router);
  private readonly _navigation = inject(CheckoutNavigation);
  private readonly _checkoutSummary = inject(CheckoutSummary);
  private readonly _orderRepository = inject(Order);
  private readonly _authService = inject(AuthService);
  private readonly _couponService = inject(CouponService);
  private readonly _creditService = inject(Credit);
  private readonly _loyaltyService = inject(Loyalty);
  private readonly _ticketRepository = inject(Ticket);
  private readonly _seatMapService = inject(SeatMapService);
  private readonly _waitlistService = inject(Waitlist);
  private readonly _messageService = inject(MessageService);

  private readonly _orderItemRepository = inject(OrderItemRepository);

  form = new FormGroup({
    firstName: new FormControl('', Validators.required),
    lastName: new FormControl('', Validators.required),
    email: new FormControl('', [Validators.required, Validators.email]),
    paymentMethod: new FormControl<EPaymentMethod | null>(EPaymentMethod.Cash, Validators.required),
  });

  readonly paymentMethods = [
    { value: EPaymentMethod.Cash, label: 'Efectivo en taquilla', icon: 'pi pi-wallet' },
    { value: EPaymentMethod.Card, label: 'Tarjeta (simulada)', icon: 'pi pi-credit-card' },
  ];

  readonly showRegistrationBanner = signal(false);
  readonly welcomeDiscountPercent = signal<number | null>(null);
  readonly creditBalance = signal(0);
  readonly useCredit = signal(false);
  readonly creditInput = signal<number | null>(null);
  readonly creditError = signal<string | null>(null);
  readonly amountToPay = computed(() => this._checkoutSummary.total());
  readonly pointsBalance = signal(0);
  readonly rewards = signal<any[]>([]);

  readonly maxCredit = computed(
    () =>
      Math.round(Math.min(this.creditBalance(), this._checkoutSummary.amountBeforeCredit()) * 100) /
      100,
  );

  readonly ticketRewards = computed(() => this.rewards().filter((r) => r.type === 'ticket' || (!r.product_id && !r.products)));
  readonly activeTicketReward = this._checkoutSummary.redeemedTicketReward;
  readonly pointsDiscount = this._checkoutSummary.pointsDiscount;
  readonly pointsSpent = this._checkoutSummary.pointsSpent;
  readonly pointsAvailable = computed(() => Math.max(0, this.pointsBalance() - this.pointsSpent() + Number(this.activeTicketReward()?.points_cost ?? 0)));

  toggleTicketReward(reward: any): void {
    if (this.activeTicketReward()?.id === reward.id) {
      this._checkoutSummary.clearTicketReward();
      this._applyCredit();
      return;
    }
    if (this.pointsAvailable() < Number(reward.points_cost ?? 0)) {
      this._messageService.add({ severity: 'warn', summary: 'Puntos insuficientes', detail: 'No te alcanzan los puntos para canjear esta entrada.' });
      return;
    }
    const discount = this._checkoutSummary.applyTicketReward(reward);
    if (discount <= 0) {
      this._messageService.add({ severity: 'warn', summary: 'No se pudo canjear', detail: 'Seleccioná al menos una butaca para canjear una entrada.' });
      return;
    }
    this._applyCredit();
  }

  getFormControl(controlName: string) {
    return this.form.get(controlName);
  }

  onUseCreditChange(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;

    this.useCredit.set(checked);

    if (checked && !this.creditInput()) this.creditInput.set(this.maxCredit());

    this._applyCredit();
  }

  onCreditInput(event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);

    this.creditInput.set(Number.isFinite(value) ? value : 0);
    this._applyCredit();
  }

  onPaymentMethodChange(event: Event): void {
    const method = (event.target as HTMLInputElement).value as EPaymentMethod;

    this._checkoutSummary.setPaymentMethod(method);
  }

  constructor() {
    this._navigation.registerSubmitHandler('pay', () => this._handleSubmit());

    inject(DestroyRef).onDestroy(() => this._navigation.unregisterSubmitHandler('pay'));
  }

  private async _handleSubmit(): Promise<boolean> {
    try {
      return await this._submit();
    } catch (error) {
      console.error('Checkout payment failed', error);

      this._messageService.add({
        severity: 'error',
        summary: 'No se pudo completar la compra',
        detail: 'Intentá de nuevo o volvé a elegir tus asientos.',
      });

      return false;
    }
  }

  async ngOnInit() {
    const profile = await this._authService.getCurrentProfile();

    this.creditBalance.set(
      profile?.id ? await this._creditService.getBalance(profile.id).catch(() => 0) : 0,
    );
    if (profile?.id) {
      const [points, rewards] = await Promise.all([
        this._loyaltyService.getBalance(profile.id).catch(() => 0),
        this._loyaltyService.getRewards().catch(() => []),
      ]);
      this.pointsBalance.set(points);
      this.rewards.set(rewards);
    }
    this._applyCredit();
    this._checkoutSummary.setPaymentMethod(this.form.controls.paymentMethod.value);

    let coupon: CouponDTO | null = null;

    console.log('profile');
    console.log(profile);

    try {
      const [applicableCoupon, welcomeCoupon] = await Promise.all([
        profile ? this._couponService.getApplicable(profile) : Promise.resolve(null),
        profile ? Promise.resolve(null) : this._couponService.getWelcomeCoupon(),
      ]);

      coupon = applicableCoupon;

      console.log(applicableCoupon);
      console.log(welcomeCoupon);

      if (!profile) {
        this.welcomeDiscountPercent.set(
          welcomeCoupon ? Number(welcomeCoupon.discount_percent) : null,
        );
        this.showRegistrationBanner.set(Boolean(welcomeCoupon));
      }
    } catch {
      this.showRegistrationBanner.set(false);
    }

    this._checkoutSummary.setCoupon(
      coupon?.id ?? null,
      this._couponService.calculateDiscount(this._checkoutSummary.subtotal(), coupon),
      coupon?.name ?? null,
    );

    if (!profile || !this.form.pristine) return;

    this.form.patchValue({
      firstName: profile.first_name,
      lastName: profile.last_name,
      email: profile.email,
    });
  }

  private async _submit(): Promise<boolean> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();

      this._messageService.add({
        severity: 'error',
        summary: 'Datos incompletos',
        detail: 'Completá tus datos personales para continuar.',
      });

      return false;
    }

    const profile = await this._authService.getCurrentProfile();

    this._applyCredit();

    if (this.creditError()) return false;

    const creditUsed = this._checkoutSummary.creditUsed();

    if (creditUsed > 0 && !profile?.id) {
      this.creditError.set('Iniciá sesión para usar el crédito de tu cuenta.');

      return false;
    }

    const paymentMethod = this.form.controls.paymentMethod.value;

    if (!paymentMethod) return false;

    this._checkoutSummary.setPaymentMethod(paymentMethod);

    const state = this._checkoutSummary.snapshot;
    const ownerId = profile?.id ?? state.userId;

    const pointsSpent = this._checkoutSummary.pointsSpent();
    if (pointsSpent > 0) {
      if (!profile?.id) {
        this._messageService.add({ severity: 'error', summary: 'Iniciá sesión', detail: 'Necesitás iniciar sesión para canjear puntos.' });
        return false;
      }
      const balance = await this._loyaltyService.getBalance(profile.id).catch(() => -1);
      if (balance < pointsSpent) {
        this._messageService.add({ severity: 'error', summary: 'Puntos insuficientes', detail: 'No tenés puntos suficientes para los canjes seleccionados.' });
        return false;
      }
    }

    if (!state.showtime?.id || !state.seats?.length) {
      this._messageService.add({
        severity: 'error',
        summary: 'Compra incompleta',
        detail: 'Volvé al paso de asientos y seleccioná tus butacas nuevamente.',
      });

      return false;
    }

    const startsAt = Date.parse(state.showtime?.starts_at);
    if (!Number.isNaN(startsAt) && startsAt < Date.now()) {
      this._messageService.add({
        severity: 'warn',
        summary: 'Función no disponible',
        detail: 'Esta función ya pasó. Elegí otro horario para continuar.',
      });
      return false;
    }

    let occupiedSeats: string[];

    try {
      occupiedSeats = await this._seatMapService.getOccupiedSeats(state.showtime.id, state.userId);
    } catch {
      this._messageService.add({
        severity: 'error',
        detail: 'No se pudo verificar la disponibilidad de las butacas. Intentá de nuevo.',
      });

      return false;
    }

    const unavailableSeats = state.seats.filter((seat: any) => occupiedSeats.includes(seat.code));

    if (unavailableSeats.length) {
      this._messageService.add({
        severity: 'error',
        detail:
          'Algunas butacas ya no están disponibles. Volvé al paso de asientos para elegir otras.',
      });

      return false;
    }

    const order = await this._orderRepository.add({
      user_id: ownerId,
      showtime_id: state.showtime.id,
      coupon_id: state.couponId ?? null,
      subtotal: this._checkoutSummary.subtotal(),
      discount_amount: this._checkoutSummary.discountAmount(),
      credit_used: creditUsed,
      total: this._checkoutSummary.total(),
      status: 'paid',
    });

    console.log('ORDER ROMPEEEEEEE');
    console.log(order);
    console.log('ORDER ROMPEEEEEEE');

    if (creditUsed > 0 && profile?.id) {
      await this._creditService.spend(profile.id, creditUsed, order.id);
    }

    if (state.couponId && ownerId) {
      await this._couponService.redeem(state.couponId, ownerId, order.id);
    }

    const seats = state.seats.map((seat: any) => ({
      order_id: order.id,
      showtime_id: order.showtime_id,
      seat_code: seat.code,
      seat_type: seat.type,
      price: seat.price,
    }));

    await this._ticketRepository.add(seats);

    if (profile?.id) {
      void this._waitlistService.complete(state.showtime.id).catch(() => {});
    }

    try {
      await this._seatMapService.releaseSeats(
        order.showtime_id,
        seats.map((seat: any) => seat.seat_code),
        state.userId,
      );
    } catch {}

    if (state.food.length > 0) {
      const orderItems = state.food.map((entry: any) => ({
        order_id: order.id,
        combo_id: entry.combo.type === 'combo' ? entry.combo.id : null,
        product_id: entry.combo.type === 'product' ? (entry.combo.productId ?? entry.combo.id) : null,
        quantity: entry.quantity,
        unit_price: entry.combo.price,
      }));

      await this._orderItemRepository.add(orderItems);
    }

    if (profile?.id) {
      const ticketReward = this._checkoutSummary.redeemedTicketReward();
      if (ticketReward && this._checkoutSummary.pointsDiscount() > 0) {
        try {
          await this._loyaltyService.redeemRewardForOrder(profile.id, ticketReward, order.id);
        } catch (error) {
          console.error('No se pudo registrar el canje de la entrada', error);
        }
      }

      for (const foodReward of this._checkoutSummary.redeemedFoodRewards()) {
        try {
          await this._loyaltyService.redeemRewardForOrder(
            profile.id,
            { id: foodReward.reward_id, points_cost: foodReward.points_cost },
            order.id,
          );
        } catch (error) {
          console.error('No se pudo registrar el canje de candy', error);
        }
      }

      try {
        await this._loyaltyService.earnFromOrder(profile.id, order.id, state.seats.length);
      } catch {
        // no bloquear la confirmación si falla la acreditación de puntos
      }
    }

    try {
      sessionStorage.setItem(
        'imangocine_order_buyer',
        JSON.stringify({ orderId: order.id, ...this.form.getRawValue() }),
      );
    } catch {}

    await this._router.navigate(['/orders', order.id, 'confirmation']);

    this._checkoutSummary.reset();

    return true;
  }

  private _applyCredit(): void {
    if (!this.useCredit()) {
      this.creditError.set(null);
      this._checkoutSummary.setCreditAmount(0);

      return;
    }

    const amount = Number(this.creditInput() ?? 0);
    const max = this.maxCredit();

    if (amount <= 0 || amount > max) {
      this.creditError.set(
        max > 0
          ? `Ingresá un monto entre ${formatCurrency(0, 'es-AR', '$', 'ARS')} y ${formatCurrency(max, 'es-AR', '$', 'ARS')}.`
          : 'No tenés crédito disponible para usar en esta compra.',
      );
      this._checkoutSummary.setCreditAmount(0);

      return;
    }

    this.creditError.set(null);
    this._checkoutSummary.setCreditAmount(Math.round(amount * 100) / 100);
  }
}
