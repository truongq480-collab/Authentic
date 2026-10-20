import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { InventoryService } from '../../../core/services/inventory.service';
import { ProductFlaconInventory } from '../../../core/models/inventory.model';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';

@Component({
  selector: 'app-inventory-management',
  imports: [CurrencyVndPipe],
  templateUrl: './inventory-management.component.html',
  styleUrl: './inventory-management.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InventoryManagementComponent {
  private readonly inventoryService = inject(InventoryService);

  readonly flaconInventory = this.inventoryService.flaconInventory;
  readonly vialInventory = this.inventoryService.vialInventory;
  readonly nearEmptyAlerts = this.inventoryService.nearEmptyAlerts;
  readonly notification = signal<string | null>(null);

  unsealNextBottle(item: ProductFlaconInventory): void {
    if (item.sealedFlacons.length === 0) {
      alert(`Sản phẩm ${item.productName} đã hết chai nguyên seal trong kho dự phòng! Cần đặt nhập thêm.`);
      return;
    }

    const ok = this.inventoryService.unsealNextBottle(item.productId);
    if (ok) {
      this.notification.set(`Đã mở niêm phong Chai #2 thành công cho ${item.productName}!`);
      setTimeout(() => this.notification.set(null), 3500);
    }
  }

  /**
   * Tính toán tỷ lệ phần trăm dung tích còn lại của Flacon một cách an toàn,
   * phòng ngừa triệt để lỗi chia cho 0 hoặc NaN khi dữ liệu rỗng.
   */
  calculateJuicePercent(currentMl: number, capacityMl: number): number {
    if (!capacityMl || capacityMl <= 0) return 0;
    return Math.min(100, Math.max(0, Math.round((currentMl / capacityMl) * 100)));
  }
}
