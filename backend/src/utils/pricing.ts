import { CouponType } from "@prisma/client";

export interface PricedLineItem {
  unitPrice: number;
  variantDelta: number;
  addonsTotal: number;
  quantity: number;
}

export interface CouponInput {
  code: string;
  type: CouponType;
  value: number;
  minOrder: number;
  maxDiscount?: number | null;
  isActive: boolean;
}

export interface PlatformFeeConfig {
  deliveryFee: number;
  platformFee: number;
  gstPercent: number;
  commissionRate: number;
  riderBaseEarning: number;
  loyaltyPointValue: number;
  freeDeliveryThreshold?: number;
}

export interface PricingResult {
  itemSubtotal: number;
  couponDiscount: number;
  loyaltyDiscount: number;
  deliveryFee: number;
  packagingFee: number;
  platformFee: number;
  taxAmount: number;
  totalAmount: number;
  commissionAmount: number;
  restaurantPayable: number;
  riderEarning: number;
  pointsUsed: number;
  freeDeliveryThreshold?: number;
  amountForFreeDelivery?: number;
}

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function calculateOrderPricing(params: {
  items: PricedLineItem[];
  coupon?: CouponInput | null;
  requestedPoints?: number;
  availablePoints?: number;
  config: PlatformFeeConfig;
}): PricingResult {
  const itemSubtotal = round2(
    params.items.reduce(
      (sum, item) =>
        sum + Math.max(0, item.unitPrice + item.variantDelta + item.addonsTotal) * Math.max(1, item.quantity),
      0,
    ),
  );

  let couponDiscount = 0;
  let deliveryFee = itemSubtotal > 0 ? Math.max(0, params.config.deliveryFee) : 0;
  const freeThreshold = params.config.freeDeliveryThreshold;
  if (freeThreshold && freeThreshold > 0 && itemSubtotal >= freeThreshold) {
    deliveryFee = 0;
  }

  if (params.coupon && params.coupon.isActive && itemSubtotal >= params.coupon.minOrder) {
    if (params.coupon.type === CouponType.FREE_DELIVERY) {
      deliveryFee = 0;
    } else if (params.coupon.type === CouponType.FLAT) {
      couponDiscount = Math.min(itemSubtotal, Math.max(0, params.coupon.value));
    } else if (params.coupon.type === CouponType.PERCENT) {
      const pctDiscount = round2(itemSubtotal * (Math.max(0, params.coupon.value) / 100));
      couponDiscount = params.coupon.maxDiscount
        ? Math.min(pctDiscount, params.coupon.maxDiscount, itemSubtotal)
        : Math.min(pctDiscount, itemSubtotal);
    }
  }

  const afterCoupon = Math.max(0, round2(itemSubtotal - couponDiscount));
  const maxRedeemPts = Math.min(
    Math.max(0, params.requestedPoints || 0),
    Math.max(0, params.availablePoints || 0),
    Math.floor(afterCoupon / Math.max(0.01, params.config.loyaltyPointValue) * 0.25),
  );
  const loyaltyDiscount = round2(maxRedeemPts * params.config.loyaltyPointValue);

  const taxableAmount = Math.max(0, round2(afterCoupon - loyaltyDiscount));
  const platformFee = itemSubtotal > 0 ? Math.max(0, params.config.platformFee) : 0;
  const taxAmount = round2(taxableAmount * (Math.max(0, params.config.gstPercent) / 100));
  const totalAmount = Math.max(0, round2(taxableAmount + deliveryFee + platformFee + taxAmount));

  const commissionAmount = round2(itemSubtotal * (Math.max(0, params.config.commissionRate) / 100));
  const restaurantPayable = Math.max(0, round2(itemSubtotal - commissionAmount));
  const riderEarning = itemSubtotal > 0 ? Math.max(0, params.config.riderBaseEarning) : 0;

  const packagingFee = 0;
  const amountForFreeDelivery =
    freeThreshold && freeThreshold > 0 && itemSubtotal < freeThreshold
      ? round2(freeThreshold - itemSubtotal)
      : 0;

  return {
    itemSubtotal,
    couponDiscount,
    loyaltyDiscount,
    deliveryFee,
    packagingFee,
    platformFee,
    taxAmount,
    totalAmount,
    commissionAmount,
    restaurantPayable,
    riderEarning,
    pointsUsed: maxRedeemPts,
    freeDeliveryThreshold: freeThreshold,
    amountForFreeDelivery,
  };
}
