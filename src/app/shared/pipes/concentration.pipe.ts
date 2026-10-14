/**
 * @file concentration.pipe.ts
 * @description Pipe định dạng nồng độ tinh dầu nước hoa tiêu chuẩn quốc tế.
 * Ví dụ:
 * - 'Extrait' -> 'Extrait de Parfum'
 * - 'EDP' -> 'Eau de Parfum'
 * - 'EDT' -> 'Eau de Toilette'
 * - 'Parfum' -> 'Pure Parfum'
 * - 'EDC' -> 'Eau de Cologne'
 */

import { Pipe, PipeTransform } from '@angular/core';
import { PerfumeConcentration } from '../../core/models/product.model';

@Pipe({
  name: 'concentration',
})
export class ConcentrationPipe implements PipeTransform {
  /**
   * Định dạng nồng độ tinh dầu
   * @param value Mã nồng độ ('Extrait', 'EDP', 'EDT', 'Parfum', 'EDC')
   * @param detailed Hiển thị kèm tỷ lệ phần trăm tinh dầu ước tính
   */
  transform(
    value: PerfumeConcentration | string | null | undefined,
    detailed: boolean = false
  ): string {
    if (!value) {
      return '';
    }

    switch (value) {
      case 'Extrait':
        return detailed ? 'Extrait de Parfum (30 - 40%+ Đậm đặc)' : 'Extrait de Parfum';
      case 'Parfum':
        return detailed ? 'Pure Parfum (20 - 30% Tinh dầu)' : 'Parfum';
      case 'EDP':
        return detailed ? 'Eau de Parfum (15 - 20% Tinh dầu)' : 'Eau de Parfum';
      case 'EDT':
        return detailed ? 'Eau de Toilette (5 - 15% Tinh dầu)' : 'Eau de Toilette';
      case 'EDC':
        return detailed ? 'Eau de Cologne (2 - 4% Tinh dầu)' : 'Eau de Cologne';
      default:
        return String(value);
    }
  }
}
