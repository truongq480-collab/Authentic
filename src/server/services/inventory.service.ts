/**
 * @file inventory.service.ts
 * @description Service quản lý tồn kho cấp độ Chai Gốc Flacon và Trạm San Chiết Lab.
 * Thực thi công thức khấu trừ hao hụt 1.5% do bay hơi & tráng ống nghiệm,
 * và tự động bật cờ cảnh báo cận đáy (< 15ml).
 */

import {
  InventoryModel,
  IProductFlaconInventory,
  VialModel,
  IEmptyVial,
  DecantLogModel,
  IDecantDeductionLog,
} from '../models';
import { AppError } from '../middlewares/error.middleware';

/** Tỷ lệ hao hụt bay hơi và tráng ống tiêu chuẩn: 1.5% */
export const EVAPORATION_LOSS_RATE = 0.015;

export interface DecantDeductionParams {
  orderId: string;
  productId: string;
  volumeExtractedMl: number;
  vialSizeMl: number;
  technicianName: string;
}

export interface DecantDeductionResult {
  inventory: IProductFlaconInventory;
  deductionLog: IDecantDeductionLog;
  vialInventory?: IEmptyVial | null;
}

export class InventoryService {
  /**
   * Tính toán hao hụt bay hơi 1.5% và tổng ml khấu trừ
   */
  calculateEvaporationLoss(volumeMl: number): {
    evaporationLossMl: number;
    totalJuiceDeductedMl: number;
  } {
    const evaporationLossMl = Number((volumeMl * EVAPORATION_LOSS_RATE).toFixed(3));
    const totalJuiceDeductedMl = Number((volumeMl + evaporationLossMl).toFixed(3));
    return { evaporationLossMl, totalJuiceDeductedMl };
  }

  /**
   * Lấy toàn bộ danh sách tồn kho Flacon
   */
  async getAllInventories(): Promise<IProductFlaconInventory[]> {
    const inventories = await InventoryModel.find({}).sort({ brand: 1, productName: 1 }).lean();
    return inventories as unknown as IProductFlaconInventory[];
  }

  /**
   * Lấy chi tiết tồn kho Flacon của 1 sản phẩm
   */
  async getInventoryByProductId(productId: string): Promise<IProductFlaconInventory> {
    const inventory = await InventoryModel.findOne({ productId }).lean();
    if (!inventory) {
      throw new AppError(404, `Không tìm thấy tồn kho Flacon cho sản phẩm: ${productId}`);
    }
    return inventory as unknown as IProductFlaconInventory;
  }

  /**
   * Lấy danh sách tồn kho vỏ chai chiết rỗng
   */
  async getAllVials(): Promise<IEmptyVial[]> {
    const vials = await VialModel.find({}).sort({ vialSizeMl: 1 }).lean();
    return vials as unknown as IEmptyVial[];
  }

  /**
   * Thực hiện khấu trừ kho tinh dầu tại Trạm San Chiết Lab
   */
  async deductDecantJuice(params: DecantDeductionParams): Promise<DecantDeductionResult> {
    const { orderId, productId, volumeExtractedMl, vialSizeMl, technicianName } = params;

    const inventory = await InventoryModel.findOne({ productId });
    if (!inventory) {
      throw new AppError(404, `Không tìm thấy tồn kho cho sản phẩm: ${productId}`);
    }

    if (!inventory.activeFlacon || inventory.activeFlacon.status !== 'OPEN') {
      throw new AppError(
        400,
        `Sản phẩm "${inventory.productName}" hiện chưa có Chai gốc mở nắp (#1) để phục vụ chiết.`,
      );
    }

    const { evaporationLossMl, totalJuiceDeductedMl } = this.calculateEvaporationLoss(volumeExtractedMl);

    if (inventory.activeFlacon.currentJuiceMl < totalJuiceDeductedMl) {
      throw new AppError(
        400,
        `Lượng tinh dầu còn lại trong Chai gốc #${inventory.activeFlacon.bottleNumber} (${inventory.activeFlacon.currentJuiceMl}ml) không đủ để chiết ${volumeExtractedMl}ml (Cần ${totalJuiceDeductedMl}ml bao gồm 1.5% hao hụt). Vui lòng khui chai mới!`,
      );
    }

    // 1. Trừ tinh dầu trong chai mở nắp #1
    inventory.activeFlacon.currentJuiceMl = Number(
      (inventory.activeFlacon.currentJuiceMl - totalJuiceDeductedMl).toFixed(3),
    );

    // 2. Cập nhật tổng dung tích kho
    inventory.totalVolumeMl = Number(
      (inventory.totalVolumeMl - totalJuiceDeductedMl).toFixed(3),
    );

    // 3. Kiểm tra ngưỡng cảnh báo cận đáy (< 15ml)
    const alertThreshold = inventory.minAlertMl || 15;
    inventory.isNearEmptyAlert = inventory.activeFlacon.currentJuiceMl < alertThreshold;
    inventory.lastUpdated = new Date();

    await inventory.save();

    // 4. Trừ 1 vỏ chai trong kho vỏ chai chiết
    const vial = await VialModel.findOne({ vialSizeMl });
    if (vial) {
      vial.quantity = Math.max(0, vial.quantity - 1);
      vial.isLowStockAlert = vial.quantity <= vial.minThreshold;
      await vial.save();
    }

    // 5. Ghi nhật ký trạm chiết
    const deductionLog = await DecantLogModel.create({
      id: `LOG-DECANT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      orderId,
      productId,
      productName: inventory.productName,
      flaconId: inventory.activeFlacon.flaconId,
      batchCode: inventory.activeFlacon.batchCode,
      volumeExtractedMl,
      evaporationLossMl,
      totalJuiceDeductedMl,
      vialSizeMl,
      technicianName,
      extractedAt: new Date(),
    });

    return {
      inventory,
      deductionLog,
      vialInventory: vial,
    };
  }
}

export const inventoryService = new InventoryService();
