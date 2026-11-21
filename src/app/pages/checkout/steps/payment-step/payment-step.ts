import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import {
  AuthService,
  CheckoutNavigation,
  CheckoutSummary,
  CouponService,
  Loyalty,
  Order,
  Ticket,
} from '@app/services';
import { OrderItemRepository } from '@app/repositories';
import { CouponDTO } from '@app/dto';

@Component({
  imports: [ReactiveFormsModule, InputTextModule],
  selector: 'app-payment-step',
  styleUrl: './payment-step.scss',
  templateUrl: './payment-step.html',
})
export class PaymentStep {
  private readonly _router = inject(Router);
  private readonly _navigation = inject(CheckoutNavigation);
  private readonly _checkoutSummary = inject(CheckoutSummary);
  private readonly _orderRepository = inject(Order);
  private readonly _authService = inject(AuthService);
  private readonly _couponService = inject(CouponService);
  private readonly _loyaltyService = inject(Loyalty);
  private readonly _ticketRepository = inject(Ticket);

  private readonly _orderItemRepository = inject(OrderItemRepository);

  form = new FormGroup({
    firstName: new FormControl('', Validators.required),
    lastName: new FormControl('', Validators.required),
    email: new FormControl('', [Validators.required, Validators.email]),
  });

  readonly showRegistrationBanner = signal(false);
  readonly welcomeDiscountPercent = signal<number | null>(null);

  getFormControl(controlName: string) {
    return this.form.get(controlName);
  }

  constructor() {
    this._navigation.registerSubmitHandler('pay', () => this._submit());

    inject(DestroyRef).onDestroy(() => this._navigation.unregisterSubmitHandler('pay'));
  }

  async ngOnInit() {
    const profile = await this._authService.getCurrentProfile();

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

      return false;
    }

    const state = this._checkoutSummary.snapshot;

    const order = await this._orderRepository.add({
      user_id: state.userId,
      showtime_id: state.showtime.id,
      coupon_id: state.couponId ?? null,
      subtotal: this._checkoutSummary.subtotal(),
      discount_amount: this._checkoutSummary.discountAmount(),
      total: this._checkoutSummary.total(),
      status: 'paid',
    });

    if (state.couponId && state.userId) {
      await this._couponService.redeem(state.couponId, state.userId, order.id);
    }

    const seats = state.seats.map((seat: any) => ({
      order_id: order.id,
      showtime_id: order.showtime_id,
      seat_code: seat.code,
      seat_type: seat.type,
      price: seat.price,
    }));

    await this._ticketRepository.add(seats);

    if (state.food.length > 0) {
      const orderItems = state.food.map((entry: any) => ({
        order_id: order.id,
        combo_id: entry.combo.type === 'combo' ? entry.combo.id : null,
        product_id: entry.combo.type === 'product' ? entry.combo.id : null,
        quantity: entry.quantity,
        unit_price: entry.combo.price,
      }));

      await this._orderItemRepository.add(orderItems);
    }

    const profile = await this._authService.getCurrentProfile();
    if (profile?.id) {
      try {
        await this._loyaltyService.earnFromOrder(
          profile.id,
          order.id,
          this._checkoutSummary.total(),
        );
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
}
