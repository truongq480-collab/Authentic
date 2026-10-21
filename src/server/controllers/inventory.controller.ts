/**
 * @file inventory.controller.ts
 * @description Controller điều phối API kho Flacon, vỏ chai rỗng và khấu trừ trạm chiết.
 */

import { Request, Response, NextFunction } from 'express';
import { inventoryService } from '../services/inventory.service';

export class InventoryController {
  async getInventories(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const inventories = await inventoryService.getAllInventories();
      res.status(200).json({
        success: true,
        data: inventories,
      });
    } catch (error) {
      next(error);
    }
  }

  async getVials(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const vials = await inventoryService.getAllVials();
      res.status(200).json({
        success: true,
        data: vials,
      });
    } catch (error) {
      next(error);
    }
  }

  async deductDecant(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { orderId, productId, volumeExtractedMl, vialSizeMl, technicianName } = req.body;
      const result = await inventoryService.deductDecantJuice({
        orderId,
        productId,
        volumeExtractedMl: Number(volumeExtractedMl),
        vialSizeMl: Number(vialSizeMl),
        technicianName,
      });

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }
}

export const inventoryController = new InventoryController();
