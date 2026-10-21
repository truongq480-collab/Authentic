/**
 * @file inventory.validation.ts
 * @description Zod Schemas xác thực khấu trừ kho tinh dầu tại Trạm San Chiết Lab.
 */

import { z } from 'zod';

export const DecantDeductionSchema = z.object({
  body: z.object({
    orderId: z.string().min(1, 'Mã đơn hàng không được để trống'),
    productId: z.string().min(1, 'Mã sản phẩm không được để trống'),
    volumeExtractedMl: z.number().positive('Số ml chiết phải lớn hơn 0'),
    vialSizeMl: z.number().positive('Dung tích vỏ chai phải lớn hơn 0'),
    technicianName: z.string().min(2, 'Tên kỹ thuật viên tối thiểu 2 ký tự').trim(),
  }),
});
