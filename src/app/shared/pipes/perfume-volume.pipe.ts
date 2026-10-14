/**
 * @file perfume-volume.pipe.ts
 * @description Pipe định dạng nhãn hiển thị dung tích nước hoa theo chuẩn Haute Parfumerie.
 * Ví dụ:
 * - 2ml -> "Mẫu thử Vial 2ml"
 * - 5ml -> "Bỏ túi Travel 5ml"
 * - 10ml -> "Chiết 10ml Signature"
 * - 20ml -> "Tiết kiệm 20ml"
 * - 70ml / 100ml -> "Fullbox 70ml / 100ml"
 */

import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'perfumeVolume',
})
export class PerfumeVolumePipe implements PipeTransform {
  /**
   * Chuyển đổi dung tích thành nhãn hiển thị trang trọng
   * @param volumeMl Dung tích (ml)
   * @param isDecant Có phải là sản phẩm chiết không (mặc định dựa vào dung tích < 50ml)
   * @param shortFormat Có sử dụng định dạng ngắn gọn không (Ví dụ: "10ml" thay vì "Chiết 10ml Signature")
   */
  transform(
    volumeMl: number | null | undefined,
    isDecant?: boolean,
    shortFormat: boolean = false
  ): string {
    if (!volumeMl || volumeMl <= 0) {
      return '';
    }

    if (shortFormat) {
      return `${volumeMl}ml`;
    }

    const decantState = isDecant ?? volumeMl < 50;

    if (!decantState) {
      return `Fullbox ${volumeMl}ml`;
    }

    switch (volumeMl) {
      case 2:
        return 'Mẫu thử Vial 2ml';
      case 5:
        return 'Bỏ túi Travel 5ml';
      case 10:
        return 'Chiết 10ml Signature';
      case 20:
        return 'Tiết kiệm 20ml';
      default:
        return `Chiết ${volumeMl}ml`;
    }
  }
}
