/**
 * @file currency-vnd.pipe.ts
 * @description Pipe định dạng số tiền sang định dạng tiền tệ Việt Nam (VNĐ).
 * Ví dụ: 1720000 -> "1.720.000 ₫" hoặc "1.720.000 đ"
 */

import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'currencyVnd',
})
export class CurrencyVndPipe implements PipeTransform {
  /**
   * Định dạng số tiền sang chuẩn hiển thị Việt Nam
   * @param value Số tiền (VNĐ)
   * @param symbol Ký hiệu tiền tệ hiển thị ('₫' hoặc 'đ', mặc định là '₫')
   * @returns Chuỗi tiền tệ đã định dạng
   */
  transform(value: number | string | null | undefined, symbol: string = '₫'): string {
    if (value === null || value === undefined || value === '') {
      return `0 ${symbol}`;
    }

    const numericValue = typeof value === 'string' ? parseFloat(value) : value;

    if (isNaN(numericValue)) {
      return `0 ${symbol}`;
    }

    // Định dạng phân tách hàng nghìn bằng dấu chấm (1.720.000)
    const formatted = Math.round(numericValue)
      .toString()
      .replace(/\B(?=(\d{3})+(?!\d))/g, '.');

    return `${formatted} ${symbol}`;
  }
}
