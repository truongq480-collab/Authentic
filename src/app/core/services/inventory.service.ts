/**
 * @file inventory.service.ts
 * @description Service quản lý tồn kho cấp độ Chai Gốc Vật Lý (Flacon-Level)
 * và Kho vỏ chai rỗng (Vials), tự động trừ ml theo công thức khấu trừ hao hụt 1.5%
 * và kích hoạt cờ cảnh báo cận đáy khi Chai #1 còn dưới 15ml.
 */

import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, catchError, tap, map, take } from 'rxjs';
import { environment } from '../../../environments/environment';
import { StorageService, STORAGE_KEYS } from './storage.service';
import {
  ProductFlaconInventory,
  EmptyVialInventory,
  DecantDeductionLog,
} from '../models/inventory.model';
import {
  MOCK_FLACON_INVENTORY,
  MOCK_EMPTY_VIAL_INVENTORY,
} from '../../mock-data/orders.mock';
import { EVAPORATION_LOSS_RATE } from '../utils/decant-pricing.util';
import { ApiResponse } from '../models/api-response.model';

@Injectable({
  providedIn: 'root',
})
export class InventoryService {
  private readonly http = inject(HttpClient);
  private readonly storage = inject(StorageService);

  constructor() {
    if (typeof window !== 'undefined') {
      this.fetchFlaconInventory().pipe(take(1)).subscribe();
      this.fetchVialInventory().pipe(take(1)).subscribe();
    }
  }

  /** Danh sách tồn kho từng chai Flacon vật lý */
  readonly flaconInventory = signal<ProductFlaconInventory[]>(
    this.storage.getItem<ProductFlaconInventory[]>(
      STORAGE_KEYS.FLACON_INVENTORY,
      MOCK_FLACON_INVENTORY
    )
  );

  /** Danh sách tồn kho vỏ chai chiết rỗng */
  readonly vialInventory = signal<EmptyVialInventory[]>(
    this.storage.getItem<EmptyVialInventory[]>(
      STORAGE_KEYS.VIAL_INVENTORY,
      MOCK_EMPTY_VIAL_INVENTORY
    )
  );

  /** Nhật ký các lần trừ kho tinh dầu tại trạm san chiết */
  readonly deductionLogs = signal<DecantDeductionLog[]>([]);

  /** Danh sách các chai Flacon đang phát tín hiệu cảnh báo cận đáy (< 15ml) */
  readonly nearEmptyAlerts = computed<ProductFlaconInventory[]>(() => {
    return this.flaconInventory().filter((item) => item.isNearEmptyAlert);
  });

  /**
   * Khấu trừ lượng tinh dầu khi kỹ thuật viên hoàn tất một ống chiết
   * Tự động tính kèm 1.5% tỷ lệ hao hụt bay hơi và tráng thành ống xi-lanh
   *
   * @param orderId Mã đơn hàng
   * @param productId Mã sản phẩm nước hoa
   * @param volumeMl Dung tích của một chai chiết (2, 5, 10, 20ml)
   * @param quantity Số lượng chai chiết
   * @param technicianName Tên kỹ thuật viên thực hiện
   */
  deductMlForDecant(
    orderId: string,
    productId: string,
    volumeMl: number,
    quantity: number,
    technicianName: string = 'Kỹ thuật viên Lab'
  ): boolean {
    let success = false;
    let logRecord: DecantDeductionLog | null = null;

    this.flaconInventory.update((list) => {
      return list.map((item) => {
        if (item.productId !== productId || !item.activeFlacon) {
          return item;
        }

        const volumeExtracted = volumeMl * quantity;
        const lossAmount = Number((volumeExtracted * EVAPORATION_LOSS_RATE).toFixed(2));
        const totalDeducted = Number((volumeExtracted + lossAmount).toFixed(2));

        const updatedJuice = Math.max(
          0,
          Number((item.activeFlacon.currentJuiceMl - totalDeducted).toFixed(2))
        );

        const isNearEmpty = updatedJuice < item.minAlertMl;

        logRecord = {
          id: `LOG-DEDUCT-${Date.now()}`,
          orderId,
          productId,
          productName: item.productName,
          flaconId: item.activeFlacon.flaconId,
          batchCode: item.activeFlacon.batchCode,
          volumeExtractedMl: volumeExtracted,
          evaporationLossMl: lossAmount,
          totalJuiceDeductedMl: totalDeducted,
          vialSizeMl: volumeMl,
          technicianName,
          createdAt: new Date().toISOString(),
        };

        success = true;

        return {
          ...item,
          activeFlacon: {
            ...item.activeFlacon,
            currentJuiceMl: updatedJuice,
            status: updatedJuice === 0 ? 'FINISHED' : 'OPEN',
          },
          totalVolumeMl: Number((item.totalVolumeMl - totalDeducted).toFixed(2)),
          isNearEmptyAlert: isNearEmpty,
          lastUpdated: new Date().toISOString(),
        };
      });
    });

    if (success && logRecord) {
      this.deductionLogs.update((logs) => [logRecord!, ...logs]);
      this.deductVial(volumeMl, quantity);
      this.saveToStorage();
      // Đồng bộ nhật ký khấu trừ lên REST API
      this.syncDeductionLogToApi(logRecord).pipe(take(1)).subscribe();
    }

    return success;
  }

  /**
   * Khui mở niêm phong chai Flacon tiếp theo (Chai #2, #3...) khi chai cũ cận đáy hoặc đã cạn
   */
  unsealNextBottle(productId: string): boolean {
    let success = false;

    this.flaconInventory.update((list) => {
      return list.map((item) => {
        if (item.productId !== productId || item.sealedFlacons.length === 0) {
          return item;
        }

        const nextSealed = item.sealedFlacons[0];
        const remainingSealed = item.sealedFlacons.slice(1);

        success = true;

        return {
          ...item,
          activeFlacon: {
            ...nextSealed,
            status: 'OPEN',
            openedAt: new Date().toISOString(),
            note: 'Chai được khui mở thay thế sau khi chai cũ chạm ngưỡng cảnh báo.',
          },
          sealedFlacons: remainingSealed,
          sealedCount: remainingSealed.length,
          isNearEmptyAlert: false,
          lastUpdated: new Date().toISOString(),
        };
      });
    });

    if (success) {
      this.saveToStorage();
    }

    return success;
  }

  /**
   * Cân chỉnh lại dung tích juice thực tế trong chai đang mở (dành cho quản lý lab kiểm kê)
   */
  calibrateJuice(productId: string, actualMl: number): void {
    this.flaconInventory.update((list) => {
      return list.map((item) => {
        if (item.productId !== productId || !item.activeFlacon) {
          return item;
        }

        const validMl = Math.max(0, actualMl);
        return {
          ...item,
          activeFlacon: {
            ...item.activeFlacon,
            currentJuiceMl: validMl,
          },
          isNearEmptyAlert: validMl < item.minAlertMl,
          lastUpdated: new Date().toISOString(),
        };
      });
    });

    this.saveToStorage();
  }

  private deductVial(sizeMl: number, quantity: number): void {
    this.vialInventory.update((vials) => {
      return vials.map((vial) => {
        if (vial.vialSizeMl === sizeMl) {
          const newQty = Math.max(0, vial.quantity - quantity);
          return {
            ...vial,
            quantity: newQty,
            isLowStockAlert: newQty <= vial.minThreshold,
          };
        }
        return vial;
      });
    });
  }

  private saveToStorage(): void {
    this.storage.setItem(STORAGE_KEYS.FLACON_INVENTORY, this.flaconInventory());
    this.storage.setItem(STORAGE_KEYS.VIAL_INVENTORY, this.vialInventory());
  }

  // ==========================================
  // REST API ASYNCHRONOUS INVENTORY SYNC
  // ==========================================

  /**
   * Tải tồn kho Flacon từ REST API
   */
  fetchFlaconInventory(): Observable<ProductFlaconInventory[]> {
    return this.http
      .get<ApiResponse<ProductFlaconInventory[]>>(`${environment.apiUrl}/inventory/flacons`)
      .pipe(
        map((res) => res?.data || []),
        tap((data) => {
          if (Array.isArray(data) && data.length > 0) {
            this.flaconInventory.set(data);
            this.storage.setItem(STORAGE_KEYS.FLACON_INVENTORY, data);
          }
        }),
        catchError((error) => {
          console.warn(
            '[InventoryService] Không thể kết nối API Kho Flacon, sử dụng cache nội bộ:',
            error?.message || error
          );
          return of(this.flaconInventory());
        })
      );
  }

  /**
   * Tải tồn kho vỏ chai chiết rỗng từ REST API
   */
  fetchVialInventory(): Observable<EmptyVialInventory[]> {
    return this.http
      .get<ApiResponse<EmptyVialInventory[]>>(`${environment.apiUrl}/inventory/vials`)
      .pipe(
        map((res) => res?.data || []),
        tap((data) => {
          if (Array.isArray(data) && data.length > 0) {
            this.vialInventory.set(data);
            this.storage.setItem(STORAGE_KEYS.VIAL_INVENTORY, data);
          }
        }),
        catchError((error) => {
          console.warn(
            '[InventoryService] Không thể kết nối API Kho vỏ chai, sử dụng cache nội bộ:',
            error?.message || error
          );
          return of(this.vialInventory());
        })
      );
  }

  /**
   * Đồng bộ nhật ký trừ kho ml lên REST API
   */
  syncDeductionLogToApi(log: DecantDeductionLog): Observable<{ success: boolean }> {
    const payload = {
      orderId: log.orderId,
      productId: log.productId,
      volumeExtractedMl: log.volumeExtractedMl,
      vialSizeMl: log.vialSizeMl,
      technicianName: log.technicianName,
    };

    return this.http
      .post<ApiResponse<{ inventory: ProductFlaconInventory; deductionLog: DecantDeductionLog }>>(
        `${environment.apiUrl}/inventory/deduct`,
        payload
      )
      .pipe(
        tap((res) => {
          console.log(
            `[InventoryService] Đã đồng bộ khấu trừ ${log.totalJuiceDeductedMl}ml cho đơn #${log.orderId} vào MongoDB.`
          );
          if (res?.data?.inventory) {
            const updatedInv = res.data.inventory;
            this.flaconInventory.update((list) =>
              list.map((inv) => (inv.productId === updatedInv.productId ? updatedInv : inv))
            );
            this.saveToStorage();
          }
        }),
        map(() => ({ success: true })),
        catchError((error) => {
          console.warn(
            `[InventoryService] Không thể đồng bộ khấu trừ đơn #${log.orderId} lên API:`,
            error?.message || error
          );
          const savedLogs = this.storage.getItem<DecantDeductionLog[]>(
            STORAGE_KEYS.INVENTORY_DEDUCTION_LOGS,
            []
          );
          this.storage.setItem(STORAGE_KEYS.INVENTORY_DEDUCTION_LOGS, [log, ...savedLogs]);
          return of({ success: false });
        })
      );
  }
}
