import { describe, it, expect } from 'vitest';
import {
  calculateVariantPriceBreakdown,
  calculateDecantVariantPrice,
  resolveAnchorBottle,
  suggestNextPerfumeVolume,
} from './decant-pricing.util';

describe('decant-pricing.util — Công thức tính giá nước hoa chiết theo dung tích', () => {
  // Ví dụ chuẩn: Chai Fullbox 100ml giá niêm yết 5.000.000₫ -> giá gốc 1ml = 50.000₫ (có hao hụt 4% = 52.000₫/ml)
  const anchor100ml = { volumeMl: 100, priceVnd: 5_000_000 };

  it('tính đúng giá Ống thử 2ml (hệ số 1.7 + phí vỏ/tem 6.000₫, hao hụt 4%)', () => {
    const res = calculateVariantPriceBreakdown(2, anchor100ml);
    // 50.000 * 1.04 * 2 * 1.7 + 6.000 = 176.800 + 6.000 = 182.800 -> làm tròn 183.000₫
    expect(res.isDecant).toBe(true);
    expect(res.multiplier).toBe(1.7);
    expect(res.packagingFeeVnd).toBe(6000);
    expect(res.finalPriceVnd).toBe(183_000);
  });

  it('tính đúng giá Chai chiết 5ml (hệ số 1.5 + phí vỏ/tem 12.000₫, hao hụt 4%)', () => {
    const price = calculateDecantVariantPrice(5, anchor100ml);
    // 50.000 * 1.04 * 5 * 1.5 + 12.000 = 390.000 + 12.000 = 402.000₫
    expect(price).toBe(402_000);
  });

  it('tính đúng giá Chai chiết 10ml chủ lực (hệ số 1.35 + phí vỏ/tem 15.000₫, hao hụt 4%)', () => {
    const price = calculateDecantVariantPrice(10, anchor100ml);
    // 50.000 * 1.04 * 10 * 1.35 + 15.000 = 702.000 + 15.000 = 717.000₫
    expect(price).toBe(717_000);
  });

  it('tính đúng giá Chai chiết 20ml và 30ml (hệ số 1.22 + phí vỏ/tem 20.000₫, hao hụt 4%)', () => {
    // 20ml: 50.000 * 1.04 * 20 * 1.22 + 20.000 = 1.268.800 + 20.000 = 1.288.800 -> 1.289.000₫
    expect(calculateDecantVariantPrice(20, anchor100ml)).toBe(1_289_000);
    // 30ml: 50.000 * 1.04 * 30 * 1.22 + 20.000 = 1.903.200 + 20.000 = 1.923.200 -> 1.923.000₫
    expect(calculateDecantVariantPrice(30, anchor100ml)).toBe(1_923_000);
  });

  it('đảm bảo đơn giá/ml giảm dần khi tăng dung tích (2ml > 5ml > 10ml > 20ml > 100ml)', () => {
    const perMl2 = calculateDecantVariantPrice(2, anchor100ml) / 2;
    const perMl5 = calculateDecantVariantPrice(5, anchor100ml) / 5;
    const perMl10 = calculateDecantVariantPrice(10, anchor100ml) / 10;
    const perMl20 = calculateDecantVariantPrice(20, anchor100ml) / 20;
    const perMl100 = calculateDecantVariantPrice(100, anchor100ml) / 100;

    expect(perMl2).toBeGreaterThan(perMl5);
    expect(perMl5).toBeGreaterThan(perMl10);
    expect(perMl10).toBeGreaterThan(perMl20);
    expect(perMl20).toBeGreaterThan(perMl100);
  });

  it('giữ nguyên giá niêm yết cho Chai Fullbox 100ml làm mỏ neo giá (Price Anchor)', () => {
    const res = calculateVariantPriceBreakdown(100, anchor100ml);
    expect(res.isDecant).toBe(false);
    expect(res.finalPriceVnd).toBe(5_000_000);
  });

  it('resolveAnchorBottle ưu tiên chai 100ml hoặc chai Fullbox lớn nhất', () => {
    const anchor = resolveAnchorBottle([
      { volumeMl: 10, price: 750_000 },
      { volumeMl: 50, price: 3_100_000 },
      { volumeMl: 100, price: 5_400_000 },
    ]);
    expect(anchor).toEqual({ volumeMl: 100, priceVnd: 5_400_000 });
  });

  it('suggestNextPerfumeVolume chọn đúng dung tích chuẩn chưa tồn tại trong bộ 2/5/10/20/100ml', () => {
    expect(suggestNextPerfumeVolume([10, 100])).toBe(2);
    expect(suggestNextPerfumeVolume([2, 5, 10, 100])).toBe(20);
    expect(suggestNextPerfumeVolume([2, 5, 10, 20])).toBe(100);
  });
});
