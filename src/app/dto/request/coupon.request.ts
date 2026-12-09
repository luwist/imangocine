import type { CouponKind } from '@app/dto';

export interface CouponRequestDTO {
  name: string;
  code: string;
  kind: CouponKind;
  discount_percent: number;
  older_than_age: number | null;
  min_age: number | null;
  max_age: number | null;
  is_active: boolean;
  starts_at: string | null;
  ends_at: string | null;
}
