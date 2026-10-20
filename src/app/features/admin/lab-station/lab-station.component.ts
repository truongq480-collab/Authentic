/**
 * @file lab-station.component.ts
 * @description Trạm San Chiết Vật Lý & Điều Phối Đơn Hàng (Lab Station Component).
 * Xử lý quy trình điều phối kỹ thuật viên, khử trùng dụng cụ borosilicate,
 * in tem nhãn chống cồn và tự động khấu trừ tồn kho Flacon gốc theo công thức định mức hao hụt.
 */

import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { PerfumeVolumePipe } from '../../../shared/pipes/perfume-volume.pipe';
import { ApiService } from '../../../core/services/api.service';
import { InventoryService } from '../../../core/services/inventory.service';
import { Order } from '../../../core/models/order.model';

@Component({
  selector: 'app-lab-station',
  imports: [CurrencyVndPipe, PerfumeVolumePipe],
  templateUrl: './lab-station.component.html',
  styleUrl: './lab-station.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LabStationComponent {
  private readonly apiService = inject(ApiService);
  private readonly inventoryService = inject(InventoryService);

  /**
   * Tỷ lệ hao hụt bay hơi và tráng xi-lanh vô trùng chuẩn Atelier (1.5%)
   */
  readonly LOSS_RATE = 1.015;

  readonly orders = this.apiService.orders;
  readonly selectedOrder = signal<Order | null>(this.orders()[0] ?? null);
  readonly successMessage = signal<string | null>(null);

  /**
   * Chọn đơn hàng cần thao tác san chiết trong hàng đợi
   */
  selectOrder(order: Order): void {
    this.selectedOrder.set(order);
  }

  /**
   * Tính toán dung tích thực tế cần trừ từ chai gốc Flacon (bao gồm 1.5% hao hụt)
   * @param volumeMl Dung tích chiết yêu cầu (2ml, 5ml, 10ml,...)
   * @param quantity Số lượng ống chiết
   * @returns Chuỗi hiển thị số ml khấu trừ định dạng 2 chữ số thập phân
   */
  calculateDeduction(volumeMl: number, quantity: number): string {
    const totalMl = (volumeMl * quantity) * this.LOSS_RATE;
    return totalMl.toFixed(2);
  }

  /**
   * Bắt đầu quy trình khử trùng ống vial và chuẩn bị san chiết
   */
  startDecanting(orderId: string): void {
    this.apiService.updateOrderStatus(orderId, 'DECANTING');
    const updated = this.apiService.getOrderById(orderId);
    if (updated) {
      this.selectedOrder.set(updated);
    }
  }

  /**
   * Hoàn tất chiết rót, niêm phong tem nhãn và tự động trừ ml vào Flacon gốc tương ứng
   */
  completeDecanting(orderId: string): void {
    const order = this.apiService.getOrderById(orderId);
    if (!order) return;

    let totalMlDeducted = 0;
    for (const item of order.items) {
      if (item.isDecant) {
        this.inventoryService.deductMlForDecant(
          order.id,
          item.productId,
          item.volumeMl,
          item.quantity,
          'Kỹ thuật viên Lab Trương Trọng'
        );
        this.apiService.markOrderItemExtracted(order.id, item.itemId, 'Kỹ thuật viên Lab Trương Trọng');
        totalMlDeducted += item.volumeMl * item.quantity * this.LOSS_RATE;
      }
    }

    this.apiService.updateOrderStatus(orderId, 'COMPLETED');
    const updated = this.apiService.getOrderById(orderId);
    if (updated) {
      this.selectedOrder.set(updated);
    }

    this.successMessage.set(
      `Đã hoàn tất san chiết đơn #${orderId}! Tổng dung tích khấu trừ từ Flacon Chai #1: ${totalMlDeducted.toFixed(2)}ml (gồm 1.5% tỷ lệ hao hụt bay hơi và tráng xi-lanh).`
    );
    setTimeout(() => this.successMessage.set(null), 5000);
  }

  /**
   * In tem nhãn Borosilicate chống mờ cồn cho lọ chiết
   */
  printDecantLabel(productName: string, volumeMl: number): void {
    this.successMessage.set(
      `Đã in tem nhãn Borosilicate chống mờ cồn cho lọ "${productName} ${volumeMl}ml"!`
    );
    setTimeout(() => this.successMessage.set(null), 4000);
  }
}
