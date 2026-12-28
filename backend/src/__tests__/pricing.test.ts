import { describe, expect, it } from "vitest";
import { CouponType } from "@prisma/client";
import { calculateOrderPricing } from "../utils/pricing";
import { hashOtp, verifyOtpHash } from "../utils/otp";

const BASE_CONFIG = {
  deliveryFee: 29,
  platformFee: 6,
  gstPercent: 5,
  commissionRate: 18,
  riderBaseEarning: 30,
  loyaltyPointValue: 0.5,
};

describe("DINE FAST Server-Side Pricing", () => {
  it("calculates subtotal, variants, addons, GST, commission and rider earning", () => {
    const res = calculateOrderPricing({
      items: [{ unitPrice: 200, variantDelta: 50, addonsTotal: 40, quantity: 2 }],
      config: BASE_CONFIG,
    });
    expect(res.itemSubtotal).toBe(580);
    expect(res.deliveryFee).toBe(29);
    expect(res.platformFee).toBe(6);
    expect(res.taxAmount).toBe(29); // 5% of 580
    expect(res.totalAmount).toBe(644);
    expect(res.commissionAmount).toBe(104.4);
    expect(res.restaurantPayable).toBe(475.6);
    expect(res.riderEarning).toBe(30);
  });

  it("applies flat coupon only when minimum order value is met", () => {
    const coupon = { code: "DINE50", type: CouponType.FLAT, value: 50, minOrder: 199, isActive: true };
    const low = calculateOrderPricing({
      items: [{ unitPrice: 120, variantDelta: 0, addonsTotal: 0, quantity: 1 }],
      coupon,
      config: BASE_CONFIG,
    });
    expect(low.couponDiscount).toBe(0);

    const eligible = calculateOrderPricing({
      items: [{ unitPrice: 250, variantDelta: 0, addonsTotal: 0, quantity: 1 }],
      coupon,
      config: BASE_CONFIG,
    });
    expect(eligible.couponDiscount).toBe(50);
    expect(eligible.taxAmount).toBe(10); // 5% of 200
  });

  it("handles FREE_DELIVERY coupon accurately", () => {
    const res = calculateOrderPricing({
      items: [{ unitPrice: 200, variantDelta: 0, addonsTotal: 0, quantity: 1 }],
      coupon: { code: "FREEDEL", type: CouponType.FREE_DELIVERY, value: 0, minOrder: 149, isActive: true },
      config: BASE_CONFIG,
    });
    expect(res.deliveryFee).toBe(0);
    expect(res.couponDiscount).toBe(0);
  });
});

describe("OTP Hash Verification", () => {
  it("verifies matching OTP and rejects wrong OTP", () => {
    const hash = hashOtp("4821");
    expect(verifyOtpHash("4821", hash)).toBe(true);
    expect(verifyOtpHash("9999", hash)).toBe(false);
  });
});
