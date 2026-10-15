import { Component, ChangeDetectionStrategy, signal } from '@angular/core';
import { MOCK_FLACON_INVENTORY, MOCK_EMPTY_VIAL_INVENTORY } from '../../../mock-data/orders.mock';
import { ProductFlaconInventory, EmptyVialInventory } from '../../../core/models/inventory.model';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';

@Component({
  selector: 'app-inventory-management',
  imports: [CurrencyVndPipe],
  templateUrl: './inventory-management.component.html',
  styleUrl: './inventory-management.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InventoryManagementComponent {
  readonly flaconInventory = signal<ProductFlaconInventory[]>(MOCK_FLACON_INVENTORY);
  readonly vialInventory = signal<EmptyVialInventory[]>(MOCK_EMPTY_VIAL_INVENTORY);
  readonly notification = signal<string | null>(null);

  unsealNextBottle(item: ProductFlaconInventory): void {
    if (item.sealedFlacons.length === 0) {
      alert(`Sản phẩm ${item.productName} đã hết chai nguyên seal trong kho dự phòng! Cần đặt nhập thêm.`);
      return;
    }

    this.flaconInventory.update((list) =>
      list.map((inv) => {
        if (inv.productId === item.productId && inv.sealedFlacons.length > 0) {
          const nextSealed = inv.sealedFlacons[0];
          const remainingSealed = inv.sealedFlacons.slice(1);
          return {
            ...inv,
            activeFlacon: {
              ...nextSealed,
              status: 'OPEN',
              openedAt: new Date().toISOString(),
              note: `Khai mở thay thế cho chai cũ đã cạn.`,
            },
            sealedFlacons: remainingSealed,
            sealedCount: remainingSealed.length,
            isNearEmptyAlert: false,
          };
        }
        return inv;
      })
    );

    this.notification.set(`Đã mở niêm phong Chai #2 thành công cho ${item.productName}!`);
    setTimeout(() => this.notification.set(null), 3500);
  }
}
