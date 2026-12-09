import { inject, Service } from '@angular/core';
import { CouponDTO, CouponRequestDTO } from '@app/dto';
import { CouponRepository } from '@app/repositories';

@Service()
export class CouponService {
  private readonly _repository = inject(CouponRepository);

  getList(): Promise<CouponDTO[]> {
    return this._repository.getList();
  }

  add(request: CouponRequestDTO): Promise<CouponDTO> {
    return this._repository.add(request);
  }

  update(id: string, request: Partial<CouponRequestDTO>): Promise<CouponDTO> {
    return this._repository.update(id, request);
  }

  remove(id: string): Promise<void> {
    return this._repository.remove(id);
  }

  async getWelcomeCoupon(): Promise<CouponDTO | null> {
    const coupons = await this._repository.getList();
    const now = new Date();

    console.log(coupons);

    return (
      coupons.find((coupon) => coupon.kind === 'first_purchase' && this._isActive(coupon, now)) ??
      null
    );
  }

  async getApplicable(profile: any): Promise<CouponDTO | null> {
    if (!profile?.id) return null;

    const [coupons, redeemedIds, hasOrders] = await Promise.all([
      this._repository.getList(),
      this._repository.getRedeemedCouponIds(profile.id),
      this._repository.hasOrders(profile.id),
    ]);

    console.log('CUPONES');
    console.log(coupons);
    console.log(redeemedIds);
    console.log(hasOrders);

    const age = this._getAge(profile.birth_date);
    const now = new Date();

    const eligible = coupons.filter((coupon) => {
      if (!this._isActive(coupon, now)) return false;

      switch (coupon.kind) {
        case 'first_purchase':
          return !hasOrders && !redeemedIds.includes(coupon.id);
        case 'age_based': {
          if (age === null) return false;

          const meetsMin = coupon.min_age === null || age >= coupon.min_age;
          const meetsMax = coupon.max_age === null || age <= coupon.max_age;

          return meetsMin && meetsMax;
        }
        case 'code':
          return !redeemedIds.includes(coupon.id);
        default:
          return false;
      }
    });

    return (
      eligible.sort((a, b) => Number(b.discount_percent) - Number(a.discount_percent))[0] ?? null
    );
  }

  calculateDiscount(subtotal: number, coupon: CouponDTO | null): number {
    if (!coupon) return 0;

    return Math.round(subtotal * Number(coupon.discount_percent)) / 100;
  }

  redeem(couponId: string, userId: string, orderId: string): Promise<void> {
    return this._repository.redeem(couponId, userId, orderId);
  }

  private _isActive(coupon: CouponDTO, now: Date): boolean {
    if (!coupon.is_active) return false;

    const startsAt = coupon.starts_at ? new Date(coupon.starts_at) : null;
    const endsAt = coupon.ends_at ? new Date(coupon.ends_at) : null;

    return (!startsAt || startsAt <= now) && (!endsAt || endsAt >= now);
  }

  private _getAge(value: unknown): number | null {
    if (!value) return null;

    const birthDate = value instanceof Date ? value : new Date(String(value));

    if (Number.isNaN(birthDate.getTime())) return null;

    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const beforeBirthday =
      today.getMonth() < birthDate.getMonth() ||
      (today.getMonth() === birthDate.getMonth() && today.getDate() < birthDate.getDate());

    if (beforeBirthday) age--;

    return age;
  }
}
