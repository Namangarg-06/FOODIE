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
  under6KmFee?: number;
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
  distanceKm?: number | null;
  under6KmFee?: number;
  normalDeliveryFee?: number;
  freeDeliveryThreshold?: number;
  amountForFreeDelivery?: number;
}

export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number | null {
  if (
    !Number.isFinite(lat1) ||
    !Number.isFinite(lng1) ||
    !Number.isFinite(lat2) ||
    !Number.isFinite(lng2) ||
    (lat1 === 0 && lng1 === 0) ||
    (lat2 === 0 && lng2 === 0)
  ) {
    return null;
  }
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return round2(R * c);
}

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function calculateOrderPricing(params: {
  items: PricedLineItem[];
  coupon?: CouponInput | null;
  requestedPoints?: number;
  availablePoints?: number;
  distanceKm?: number | null;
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
  const normalDeliveryFee = Math.max(0, params.config.deliveryFee);
  const hasUnder6KmRule = params.config.under6KmFee !== undefined;
  const distKm = typeof params.distanceKm === "number" && Number.isFinite(params.distanceKm)
    ? round2(params.distanceKm)
    : null;

  let deliveryFee = 0;
  if (itemSubtotal > 0) {
    if (hasUnder6KmRule && distKm !== null && distKm <= 6) {
      deliveryFee = Math.max(0, params.config.under6KmFee!);
    } else {
      deliveryFee = normalDeliveryFee;
    }
  }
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
    distanceKm: distKm,
    under6KmFee: params.config.under6KmFee,
    normalDeliveryFee,
    freeDeliveryThreshold: freeThreshold,
    amountForFreeDelivery,
  };
}
