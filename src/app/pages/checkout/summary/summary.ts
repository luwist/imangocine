import { CommonModule } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { EPaymentMethod } from '@app/enums';
import { MinuteToHoursPipe } from '@app/pipes';
import { CheckoutNavigation, CheckoutSummary } from '@app/services';
import { ButtonModule } from '@openng/optimus-ui/button';

@Component({
  imports: [CommonModule, ButtonModule, MinuteToHoursPipe],
  selector: 'app-summary',
  styleUrl: './summary.scss',
  templateUrl: './summary.html',
})
export class Summary {
  private readonly _summary = inject(CheckoutSummary);
  private readonly _navigation = inject(CheckoutNavigation);

  readonly state = this._summary.state;
  readonly subtotal = this._summary.subtotal;
  readonly discountAmount = this._summary.discountAmount;
  readonly creditUsed = this._summary.creditUsed;
  readonly couponName = this._summary.couponName;
  readonly pointsDiscount = this._summary.pointsDiscount;
  readonly redeemedTicketReward = this._summary.redeemedTicketReward;
  readonly total = this._summary.total;
  readonly paymentMethod = this._summary.paymentMethod;
  readonly paymentMethodLabel = computed(() => {
    switch (this.paymentMethod()) {
      case EPaymentMethod.Cash:
        return 'Efectivo en taquilla';
      case EPaymentMethod.Card:
        return 'Tarjeta (simulada)';
      default:
        return null;
    }
  });
  readonly continueLabel = this._navigation.continueLabel;
  readonly submitting = this._navigation.submitting;
  readonly canContinue = this._navigation.canContinue;

  onContinue(): Promise<void> {
    return this._navigation.continue();
  }
}
