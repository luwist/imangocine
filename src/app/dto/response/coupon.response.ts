export type CouponKind = 'first_purchase' | 'age_based' | 'code';

export interface CouponDTO {
  id: string;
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
  created_at: string;
}
