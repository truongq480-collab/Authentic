/**
 * @file inventory.service.test.ts
 * @description Unit tests cho công thức khấu trừ hao hụt bay hơi 1.5% tại Trạm San Chiết Lab.
 */

import { describe, it, expect } from 'vitest';
import { InventoryService, EVAPORATION_LOSS_RATE } from './inventory.service';

describe('InventoryService - Công thức khấu trừ san chiết Lab Station', () => {
  const service = new InventoryService();

  it('phải áp dụng đúng tỷ lệ hao hụt bay hơi chuẩn 1.5%', () => {
    expect(EVAPORATION_LOSS_RATE).toBe(0.015);
  });

  it('phải tính toán chính xác hao hụt và tổng ml trừ kho cho size 10ml (Signature)', () => {
    const result = service.calculateEvaporationLoss(10);
    // 10ml * 0.015 = 0.15ml
    expect(result.evaporationLossMl).toBe(0.15);
    // 10 + 0.15 = 10.15ml
    expect(result.totalJuiceDeductedMl).toBe(10.15);
  });

  it('phải tính toán chính xác hao hụt và tổng ml trừ kho cho size 5ml (Travel)', () => {
    const result = service.calculateEvaporationLoss(5);
    // 5ml * 0.015 = 0.075ml
    expect(result.evaporationLossMl).toBe(0.075);
    // 5 + 0.075 = 5.075ml
    expect(result.totalJuiceDeductedMl).toBe(5.075);
  });

  it('phải tính toán chính xác hao hụt và tổng ml trừ kho cho size 2ml (Sample)', () => {
    const result = service.calculateEvaporationLoss(2);
    // 2ml * 0.015 = 0.03ml
    expect(result.evaporationLossMl).toBe(0.03);
    // 2 + 0.03 = 2.03ml
    expect(result.totalJuiceDeductedMl).toBe(2.03);
  });

  it('phải tính toán chính xác hao hụt và tổng ml trừ kho cho size 20ml (Long-term)', () => {
    const result = service.calculateEvaporationLoss(20);
    // 20ml * 0.015 = 0.3ml
    expect(result.evaporationLossMl).toBe(0.3);
    // 20 + 0.3 = 20.3ml
    expect(result.totalJuiceDeductedMl).toBe(20.3);
  });
});
