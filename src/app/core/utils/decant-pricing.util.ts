/**
 * @file decant-pricing.util.ts
 * @description Bộ công cụ tính toán giá bán nước hoa chiết tự động (Dynamic ML Multiplier Formula)
 * và tự động sinh mã vạch Barcode SKU cho hệ thống Authentic Haute Parfumerie.
 */

import { PerfumeVariant } from '../models/product.model';

/**
 * Bảng quy ước chi phí phụ kiện theo từng kích cỡ dung tích chiết
 * (Đã phê duyệt chính xác theo nghiệp vụ):
 * - 2ml: 15.000 VNĐ (Ống sample thủy tinh + nắp kim loại bấm + tem nhỏ)
 * - 5ml: 25.000 VNĐ (Vỏ chiết rỗng + tem QR)
 * - 10ml: 35.000 VNĐ (Vỏ chiết cao cấp mạ vàng 18K/bạc + tem laser)
 * - 20ml: 50.000 VNĐ (Vỏ chiết dung tích lớn)
 */
export const ACCESSORY_COST_BY_VOLUME: Record<number, number> = {
  2: 15000,
  5: 25000,
  10: 35000,
  20: 50000,
};

/**
 * Hệ số biên lợi nhuận tiêu chuẩn theo kích cỡ dung tích
 * (Quy luật tỷ suất nghịch đảo dung tích - có thể tùy chỉnh linh hoạt):
 * - 2ml (Discovery Vial): 2.0x
 * - 5ml (Travel Size): 1.5x
 * - 10ml (Signature Best-Seller): 1.3x
 * - 20ml (Long-term): 1.15x
 */
export const DEFAULT_MULTIPLIER_BY_VOLUME: Record<number, number> = {
  2: 2.0,
  5: 1.5,
  10: 1.3,
  20: 1.15,
};

/** Tỷ lệ khấu trừ hao hụt bay hơi và tráng ống nghiệm chuẩn: 1.5% */
export const EVAPORATION_LOSS_RATE = 0.015;

/**
 * Làm tròn số tiền về mức dễ đọc (làm tròn tới hàng nghìn hoặc 5.000 / 10.000 VNĐ)
 * @param amount Số tiền thô
 * @param roundTo Mức làm tròn (mặc định 10.000 VNĐ)
 */
export function roundCurrencyVnd(amount: number, roundTo: number = 10000): number {
  return Math.round(amount / roundTo) * roundTo;
}

/**
 * Tính giá bán lẻ của một dung tích chiết theo công thức Dynamic ML Multiplier
 *
 * Công thức:
 * Giá bán = ((Giá Fullbox / Dung tích Fullbox) * X) * (1 + 0.015) * Multiplier + Phụ kiện
 *
 * @param fullboxPrice Giá niêm yết chai nguyên seal của hãng (VNĐ)
 * @param fullboxVolumeMl Dung tích chai gốc (Ví dụ: 70ml, 100ml)
 * @param decantVolumeMl Dung tích muốn chiết (2ml, 5ml, 10ml, 20ml)
 * @param customMultiplier Hệ số lợi nhuận tùy chỉnh (nếu bỏ trống sẽ lấy hệ số mặc định theo size)
 * @param customAccessoryCost Chi phí phụ kiện tùy chỉnh (nếu bỏ trống sẽ lấy theo bảng phụ kiện chuẩn)
 * @returns Giá bán lẻ (VNĐ) đã được làm tròn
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

  // 1. Đơn giá cơ sở của 1ml tinh dầu gốc
  const basePricePerMl = fullboxPrice / fullboxVolumeMl;

  // 2. Giá trị tinh dầu của lượng ml chiết
  const rawJuiceCost = basePricePerMl * decantVolumeMl;

  // 3. Bù hao hụt bay hơi và tráng ống nghiệm (1.5%)
  const juiceCostWithLoss = rawJuiceCost * (1 + EVAPORATION_LOSS_RATE);

  // 4. Nhân hệ số biên lợi nhuận
  const multiplier = customMultiplier ?? DEFAULT_MULTIPLIER_BY_VOLUME[decantVolumeMl] ?? 1.3;
  const juicePriceWithMargin = juiceCostWithLoss * multiplier;

  // 5. Cộng chi phí phụ kiện vỏ chai & vòi xịt
  const accessoryCost = customAccessoryCost ?? ACCESSORY_COST_BY_VOLUME[decantVolumeMl] ?? 25000;

  // 6. Tổng giá bán cuối cùng đã làm tròn
  const finalPrice = juicePriceWithMargin + accessoryCost;
  return roundCurrencyVnd(finalPrice, 10000);
}

/**
 * Tự động sinh mã Barcode / SKU cho từng biến thể chiết
 * Ví dụ: Mã gốc 'MFK-BR540-EXT' -> 'MFK-BR540-EXT-10ML'
 *
 * @param baseSku Mã SKU gốc của chai nước hoa
 * @param volumeMl Dung tích của biến thể
 */
export function generateVariantBarcode(baseSku: string, volumeMl: number): string {
  const cleanSku = baseSku.trim().toUpperCase();
  return `${cleanSku}-${volumeMl}ML`;
}

/**
 * Tự động tạo danh sách tất cả các biến thể (2ml, 5ml, 10ml, 20ml, Fullbox) cho một sản phẩm nước hoa
 *
 * @param baseSku Mã SKU gốc của chai nước hoa
 * @param fullboxPrice Giá niêm yết chai fullbox
 * @param fullboxVolumeMl Dung tích chai fullbox (70ml, 100ml)
 */
export function generateAllDecantVariants(
  baseSku: string,
  fullboxPrice: number,
  fullboxVolumeMl: number,
  customMultipliers?: Record<number, number>
): PerfumeVariant[] {
  const volumes = [2, 5, 10, 20];

  const decantVariants: PerfumeVariant[] = volumes.map((volume) => {
    const customMul = customMultipliers ? customMultipliers[volume] : undefined;
    const price = calculateDecantPrice(fullboxPrice, fullboxVolumeMl, volume, customMul);
    const multiplier = customMul ?? DEFAULT_MULTIPLIER_BY_VOLUME[volume] ?? 1.3;
    const accessoryCost = ACCESSORY_COST_BY_VOLUME[volume] || 25000;
    const costPrice = roundCurrencyVnd(
      (fullboxPrice / fullboxVolumeMl) * volume * (1 + EVAPORATION_LOSS_RATE) + accessoryCost,
      1000
    );

    let label = `Chiết ${volume}ml`;
    if (volume === 2) label = 'Mẫu thử Vial 2ml';
    if (volume === 5) label = 'Bỏ túi Travel 5ml';
    if (volume === 10) label = 'Chiết 10ml Signature';
    if (volume === 20) label = 'Tiết kiệm 20ml';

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

  // Thêm biến thể chai Fullbox nguyên seal
  const fullboxVariant: PerfumeVariant = {
    id: `VAR-${baseSku}-${fullboxVolumeMl}ML`,
    volumeMl: fullboxVolumeMl,
    label: `Fullbox ${fullboxVolumeMl}ml Nguyên Seal`,
    isDecant: false,
    price: fullboxPrice,
    costPrice: roundCurrencyVnd(fullboxPrice * 0.7, 10000), // Ước lượng giá vốn 70%
    barcode: generateVariantBarcode(baseSku, fullboxVolumeMl),
    multiplier: 1.0,
    accessoryCost: 0,
    isAvailable: true,
  };

  return [...decantVariants, fullboxVariant];
}
