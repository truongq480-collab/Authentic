// [FLOW-07] Quản lý Sản phẩm & Giá chiết — Công thức tự động tính giá chiết 2ml/5ml/10ml/20ml từ giá Fullbox
/**
 * @file decant-pricing.util.ts
 * @description Bộ công cụ tính toán giá bán nước hoa chiết tự động theo dung tích
 * và tự động sinh mã vạch Barcode SKU cho hệ thống Authentic Haute Parfumerie.
 *
 * Nguyên lý kinh doanh:
 * - Lấy đơn giá gốc 1ml = (Giá chai gốc Fullbox / Dung tích chai gốc Fullbox) × (1 + tỷ lệ hao hụt 4%).
 * - Hao hụt 4% (trong biên 3–5%) bù cho tinh dầu bay hơi & bám thành xi-lanh/ống chiết.
 * - Nhân hệ số lợi nhuận giảm dần theo dung tích + cộng phí cố định (vỏ chai, vòi xịt tốt, tem nhãn, hộp chống sốc, công chiết):
 *   + Ống thử 2ml (Sample, ≤ 2ml): hệ số 1.7 (1.6–1.8) + phí vỏ/tem 6.000₫ (5.000–8.000₫)
 *   + Chai chiết 5ml (3–5ml): hệ số 1.5 (1.45–1.55) + phí vỏ/tem 12.000₫ (10.000–15.000₫)
 *   + Chai chiết 10ml chủ lực (6–10ml): hệ số 1.35 (1.3–1.4) + phí vỏ/tem 15.000₫ (12.000–18.000₫)
 *   + Chai chiết 20ml–30ml (11–49ml): hệ số 1.22 (1.2–1.25) + phí vỏ/tem 20.000₫ (18.000–25.000₫)
 *   + Chai Fullbox / Tester (≥ 50ml): giữ nguyên giá niêm yết của shop làm mỏ neo giá (Price Anchor).
 */

import { PerfumeVariant } from '../models/product.model';

export interface DecantPricingTier {
  readonly label: string;
  readonly maxVolumeMl: number;
  readonly multiplier: number;
  readonly packagingFeeVnd: number;
}

export interface DecantAnchorBottle {
  readonly volumeMl: number;
  readonly priceVnd: number;
}

export interface DecantPriceBreakdown {
  readonly volumeMl: number;
  readonly isDecant: boolean;
  readonly basePricePerMl: number;
  readonly lossRate: number;
  readonly multiplier: number;
  readonly packagingFeeVnd: number;
  readonly rawPriceVnd: number;
  readonly finalPriceVnd: number;
}

/** Tỷ lệ khấu trừ hao hụt bay hơi & bám thành ống chiết chuẩn: 4% (trong khoảng 3% – 5%) */
export const EVAPORATION_LOSS_RATE = 0.04;
export const DEFAULT_DECANT_LOSS_RATE = EVAPORATION_LOSS_RATE;

/** Phí vỏ chai chiết, vòi xịt, tem nhãn, hộp chống sốc & công chiết theo từng mốc dung tích (VNĐ) */
export const ACCESSORY_COST_BY_VOLUME: Record<number, number> = {
  2: 6000,
  5: 12000,
  10: 15000,
  20: 20000,
  30: 20000,
};

/** Hệ số biên lợi nhuận giảm dần theo kích cỡ dung tích chiết */
export const DEFAULT_MULTIPLIER_BY_VOLUME: Record<number, number> = {
  2: 1.7,
  5: 1.5,
  10: 1.35,
  20: 1.22,
  30: 1.22,
};

/** Bậc hệ số và phí vỏ/tem cố định theo từng mốc dung tích chiết */
export const DECANT_PRICING_TIERS: readonly DecantPricingTier[] = [
  { label: 'Ống thử 2ml (Sample)', maxVolumeMl: 2, multiplier: 1.7, packagingFeeVnd: 6000 },
  { label: 'Chai chiết 5ml', maxVolumeMl: 5, multiplier: 1.5, packagingFeeVnd: 12000 },
  { label: 'Chai chiết 10ml (Chủ lực)', maxVolumeMl: 10, multiplier: 1.35, packagingFeeVnd: 15000 },
  { label: 'Chai chiết 20ml – 30ml', maxVolumeMl: 49, multiplier: 1.22, packagingFeeVnd: 20000 },
];

/** 5 mốc dung tích chuẩn tự động (từ thấp đến cao): 2ml, 5ml, 10ml, 20ml, 100ml */
export const STANDARD_PERFUME_VOLUMES_ML: readonly number[] = [2, 5, 10, 20, 100];

/** Làm tròn số tiền VNĐ về bội số dễ đọc (mặc định 1.000₫) */
export function roundCurrencyVnd(amount: number, roundTo: number = 1000): number {
  return Math.round(amount / roundTo) * roundTo;
}

/**
 * Tìm chai Fullbox / Tester chuẩn (≥ 50ml, ưu tiên 100ml hoặc chai lớn nhất có giá > 0)
 * để làm mỏ neo giá (Price Anchor) tính đơn giá gốc/ml.
 */
export function resolveAnchorBottle(
  variants: ReadonlyArray<{ volumeMl: number; price: number }>
): DecantAnchorBottle | null {
  const valid = variants.filter((v) => Number(v.volumeMl) > 0 && Number(v.price) > 0);
  if (valid.length === 0) return null;

  const fullboxes = valid.filter((v) => Number(v.volumeMl) >= 50);
  if (fullboxes.length > 0) {
    const exact100 = fullboxes.find((v) => Number(v.volumeMl) === 100);
    if (exact100) {
      return { volumeMl: Number(exact100.volumeMl), priceVnd: Number(exact100.price) };
    }
    const largest = [...fullboxes].sort((a, b) => Number(b.volumeMl) - Number(a.volumeMl))[0];
    return { volumeMl: Number(largest.volumeMl), priceVnd: Number(largest.price) };
  }

  const largest = [...valid].sort((a, b) => Number(b.volumeMl) - Number(a.volumeMl))[0];
  return { volumeMl: Number(largest.volumeMl), priceVnd: Number(largest.price) };
}

/** Lấy cấu hình hệ số nhân & phí vỏ/tem tương ứng với dung tích chiết (< 50ml). */
export function getDecantPricingTier(volumeMl: number): DecantPricingTier {
  const vol = Math.max(1, Number(volumeMl) || 1);
  for (const tier of DECANT_PRICING_TIERS) {
    if (vol <= tier.maxVolumeMl) {
      return tier;
    }
  }
  return DECANT_PRICING_TIERS[DECANT_PRICING_TIERS.length - 1];
}

/**
 * Tính giá bán lẻ đề xuất kèm chi tiết từng thành phần cho một dung tích (ml) dựa trên chai gốc Fullbox.
 */
export function calculateVariantPriceBreakdown(
  volumeMl: number,
  anchor: DecantAnchorBottle,
  lossRate: number = DEFAULT_DECANT_LOSS_RATE
): DecantPriceBreakdown {
  const safeVol = Math.max(1, Number(volumeMl) || 1);
  const safeAnchorVol = Math.max(1, Number(anchor.volumeMl) || 100);
  const safeAnchorPrice = Math.max(0, Number(anchor.priceVnd) || 0);
  const basePricePerMl = safeAnchorPrice / safeAnchorVol;

  if (safeVol >= 50) {
    const rawPriceVnd =
      safeVol === safeAnchorVol ? safeAnchorPrice : basePricePerMl * safeVol;
    const finalPriceVnd = roundCurrencyVnd(rawPriceVnd, 1000);
    return {
      volumeMl: safeVol,
      isDecant: false,
      basePricePerMl,
      lossRate: 0,
      multiplier: 1,
      packagingFeeVnd: 0,
      rawPriceVnd,
      finalPriceVnd,
    };
  }

  const tier = getDecantPricingTier(safeVol);
  const effectivePerMl = basePricePerMl * (1 + lossRate);
  const rawPriceVnd = effectivePerMl * safeVol * tier.multiplier + tier.packagingFeeVnd;
  const finalPriceVnd = roundCurrencyVnd(rawPriceVnd, 1000);

  return {
    volumeMl: safeVol,
    isDecant: true,
    basePricePerMl,
    lossRate,
    multiplier: tier.multiplier,
    packagingFeeVnd: tier.packagingFeeVnd,
    rawPriceVnd,
    finalPriceVnd,
  };
}

/** Trả về nhanh giá bán cuối cùng (VNĐ, đã làm tròn 1.000₫) cho một dung tích. */
export function calculateDecantVariantPrice(
  volumeMl: number,
  anchor: DecantAnchorBottle,
  lossRate: number = DEFAULT_DECANT_LOSS_RATE
): number {
  return calculateVariantPriceBreakdown(volumeMl, anchor, lossRate).finalPriceVnd;
}

/**
 * Tính giá bán lẻ của một dung tích chiết theo công thức chuẩn (hỗ trợ tùy chỉnh hệ số & phí phụ kiện).
 */
export function calculateDecantPrice(
  fullboxPrice: number,
  fullboxVolumeMl: number,
  decantVolumeMl: number,
  customMultiplier?: number,
  customAccessoryCost?: number
): number {
  if (fullboxVolumeMl <= 0 || decantVolumeMl <= 0) {
    return 0;
  }

  if (decantVolumeMl >= 50) {
    const raw =
      decantVolumeMl === fullboxVolumeMl
        ? fullboxPrice
        : (fullboxPrice / fullboxVolumeMl) * decantVolumeMl;
    return roundCurrencyVnd(raw, 1000);
  }

  const tier = getDecantPricingTier(decantVolumeMl);
  const basePricePerMl = fullboxPrice / fullboxVolumeMl;
  const juiceCostWithLoss = basePricePerMl * decantVolumeMl * (1 + EVAPORATION_LOSS_RATE);
  const multiplier = customMultiplier ?? tier.multiplier;
  const accessoryCost = customAccessoryCost ?? tier.packagingFeeVnd;

  return roundCurrencyVnd(juiceCostWithLoss * multiplier + accessoryCost, 1000);
}

/** Chọn dung tích chuẩn tiếp theo chưa xuất hiện trong danh sách biến thể hiện tại. */
export function suggestNextPerfumeVolume(existingVolumesMl: readonly number[]): number {
  const used = new Set(existingVolumesMl.map((v) => Math.round(Number(v))));
  for (const vol of STANDARD_PERFUME_VOLUMES_ML) {
    if (!used.has(vol)) return vol;
  }
  const maxExisting = existingVolumesMl.reduce((m, v) => Math.max(m, Number(v) || 0), 0);
  return maxExisting + 10;
}

/** Tự động sinh mã Barcode / SKU cho từng biến thể chiết. */
export function generateVariantBarcode(baseSku: string, volumeMl: number): string {
  const cleanSku = baseSku.trim().toUpperCase();
  return `${cleanSku}-${volumeMl}ML`;
}

/** Tự động tạo danh sách đầy đủ các biến thể (2ml, 5ml, 10ml, 20ml, Fullbox) theo công thức chuẩn. */
export function generateAllDecantVariants(
  baseSku: string,
  fullboxPrice: number,
  fullboxVolumeMl: number,
  customMultipliers?: Record<number, number>
): PerfumeVariant[] {
  const volumes = [2, 5, 10, 20];

  const decantVariants: PerfumeVariant[] = volumes.map((volume) => {
    const tier = getDecantPricingTier(volume);
    const customMul = customMultipliers ? customMultipliers[volume] : undefined;
    const price = calculateDecantPrice(fullboxPrice, fullboxVolumeMl, volume, customMul);
    const multiplier = customMul ?? tier.multiplier;
    const accessoryCost = tier.packagingFeeVnd;
    const costPrice = roundCurrencyVnd(
      (fullboxPrice / fullboxVolumeMl) * volume * (1 + EVAPORATION_LOSS_RATE) + accessoryCost,
      1000
    );

    let label = `Chiết ${volume}ml`;
    if (volume === 2) label = 'Ống thử 2ml (Sample)';
    if (volume === 5) label = 'Chai chiết 5ml';
    if (volume === 10) label = 'Chai chiết 10ml (Chủ lực)';
    if (volume === 20) label = 'Chai chiết 20ml';

    return {
      id: `VAR-${baseSku}-${volume}ML`,
      volumeMl: volume,
      label,
      isDecant: true,
      price,
      costPrice,
      barcode: generateVariantBarcode(baseSku, volume),
      multiplier,
      accessoryCost,
      isAvailable: true,
    };
  });

  const fullboxVariant: PerfumeVariant = {
    id: `VAR-${baseSku}-${fullboxVolumeMl}ML`,
    volumeMl: fullboxVolumeMl,
    label: `Fullbox ${fullboxVolumeMl}ml Nguyên Seal`,
    isDecant: false,
    price: fullboxPrice,
    costPrice: roundCurrencyVnd(fullboxPrice * 0.7, 10000),
    barcode: generateVariantBarcode(baseSku, fullboxVolumeMl),
    multiplier: 1.0,
    accessoryCost: 0,
    isAvailable: true,
  };

  return [...decantVariants, fullboxVariant];
}
