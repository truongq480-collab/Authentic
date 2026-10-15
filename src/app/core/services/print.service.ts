/**
 * @file print.service.ts
 * @description Service hỗ trợ kích hoạt lệnh in nhiệt khổ K80 (80mm)
 * và định dạng dữ liệu hóa đơn cho quầy thu ngân POS.
 */

import { Injectable, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Order } from '../models/order.model';

@Injectable({
  providedIn: 'root',
})
export class PrintService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  /**
   * Kích hoạt lệnh in hệ thống cho hóa đơn K80
   * (Sử dụng CSS @media print thiết lập khổ giấy 80mm không lề thừa)
   */
  printReceipt(): boolean {
    if (!this.isBrowser) {
      return false;
    }

    try {
      window.print();
      return true;
    } catch (error) {
      console.error('[PrintService] Không thể mở hộp thoại in:', error);
      return false;
    }
  }

  /**
   * Định dạng chuỗi văn bản cho hóa đơn in nhiệt dự phòng (Raw Text ESC/POS)
   */
  formatRawReceiptText(order: Order): string {
    const divider = '================================';
    const subDivider = '--------------------------------';
    const lines: string[] = [];

    lines.push('       AUTHENTIC HAUTE PARFUMERIE       ');
    lines.push('    Trực thuộc hệ thống Nước hoa Niche  ');
    lines.push('  Tầng 1, TTTM Landmark 81, TP. HCM     ');
    lines.push('  Hotline: 1900 8899 - Web: authentic.vn');
    lines.push(divider);
    lines.push('       PHIẾU THANH TOÁN BÁN LẺ          ');
    lines.push(`Số HĐ : ${order.id}`);
    lines.push(`Ngày  : ${new Date(order.createdAt).toLocaleString('vi-VN')}`);
    lines.push(`Thu ngân: ${order.cashierName || 'Lê Hoàng'}`);
    lines.push(subDivider);
    lines.push('Tên Mùi Hương          SL     Thành Tiền');
    lines.push(subDivider);

    order.items.forEach((item) => {
      const typeLabel = item.isDecant ? `Chiết ${item.volumeMl}ml` : 'Fullbox';
      lines.push(`${item.productName.slice(0, 24)}`);
      lines.push(`  ${typeLabel.padEnd(16)} x${item.quantity}  ${item.totalPrice.toLocaleString('vi-VN')} đ`);
    });

    lines.push(subDivider);
    lines.push(`Tổng tiền hàng : ${order.subtotal.toLocaleString('vi-VN')} đ`);
    if (order.discountAmount > 0) {
      lines.push(`Chiết khấu     : -${order.discountAmount.toLocaleString('vi-VN')} đ`);
    }
    lines.push(divider);
    lines.push(`TỔNG THANH TOÁN: ${order.finalTotal.toLocaleString('vi-VN')} đ`);
    lines.push(`Phương thức    : ${order.paymentMethod}`);
    lines.push(divider);
    lines.push('* ĐẶC QUYỀN HOÀN 100% TIỀN CHIẾT *');
    lines.push('Quý khách lên Fullbox trong 30 ngày');
    lines.push('được hoàn 100% giá chai chiết này.');
    lines.push('      CẢM ƠN QUÝ KHÁCH & HẸN GẶP LẠI!   ');

    return lines.join('\n');
  }
}
