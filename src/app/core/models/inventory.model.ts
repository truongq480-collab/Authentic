/**
 * @file inventory.model.ts
 * @description Định nghĩa mô hình quản lý tồn kho cấp độ Chai Gốc Vật Lý (Flacon-Level)
 * và Kho vỏ chai rỗng (Vials: 2ml, 5ml, 10ml, 20ml) cho hệ thống san chiết Authentic.
 */

/** Trạng thái của một chai nước hoa gốc vật lý (Flacon) */
export type FlaconStatus =
  | 'OPEN'       // Chai đang mở nắp để chiết cho khách
  | 'SEALED'     // Chai mới nguyên seal trong kho lưu trữ
  | 'FINISHED';   // Chai đã chiết cạn hết ml

/**
 * Thông tin chi tiết một chai nước hoa gốc vật lý (Flacon) cụ thể trong xưởng chiết
 */
export interface PhysicalFlacon {
  /** Mã chai vật lý duy nhất (Ví dụ: 'FLACON-BR540-001') */
  flaconId: string;
  /** Số thứ tự chai (Chai #1, Chai #2, Chai #3...) */
  bottleNumber: number;
  /** Mã Batch code của hãng in dưới đáy chai (Ví dụ: '23241A') */
  batchCode: string;
  /** Dung tích gốc của chai (ml) (Ví dụ: 70ml, 100ml, 200ml) */
  originalCapacityMl: number;
  /** Số ml tinh dầu thực tế còn lại trong chai */
  currentJuiceMl: number;
  /** Trạng thái mở nắp / nguyên seal */
  status: FlaconStatus;
  /** Thời điểm khui mở nắp chai lần đầu */
  openedAt?: string;
  /** Thời điểm chiết cạn hết chai */
  finishedAt?: string;
  /** Ghi chú tình trạng chai của kỹ thuật viên */
  note?: string;
}

/**
 * Tồn kho tổng hợp dung tích tinh dầu của một sản phẩm nước hoa
 */
export interface ProductFlaconInventory {
  /** ID sản phẩm */
  productId: string;
  /** Tên nước hoa */
  productName: string;
  /** Hãng sản xuất */
  brand: string;
  /** Chai gốc đang mở nắp hiện tại phục vụ chiết (Chai #1) */
  activeFlacon?: PhysicalFlacon;
  /** Danh sách các chai nguyên seal dự phòng đang có trong kho (Chai #2, Chai #3...) */
  sealedFlacons: PhysicalFlacon[];
  /** Tổng số lượng chai nguyên seal */
  sealedCount: number;
  /** Tổng lượng ml tinh dầu thực tế trong toàn bộ kho (Chai đang mở + Các chai nguyên seal) */
  totalVolumeMl: number;
  /** Ngưỡng cảnh báo cận đáy chai đang chiết (Mặc định: 15ml) */
  minAlertMl: number;
  /** Cờ cảnh báo lượng ml trong chai đang mở < 15ml (cần chuẩn bị khui chai mới) */
  isNearEmptyAlert: boolean;
  /** Lần cập nhật kho gần nhất */
  lastUpdated: string;
}

/**
 * Tồn kho vỏ chai chiết rỗng theo từng kích cỡ
 */
export interface EmptyVialInventory {
  /** Dung tích vỏ chai: 2ml, 5ml, 10ml, 20ml */
  vialSizeMl: number;
  /** Tên vật tư (Ví dụ: 'Ống Sample Borosilicate 2ml', 'Vỏ chiết kim loại vi hạt Gold 10ml') */
  label: string;
  /** Số lượng vỏ chai còn tồn trong kho xưởng */
  quantity: number;
  /** Ngưỡng cảnh báo sắp hết vỏ chai */
  minThreshold: number;
  /** Giá nhập chi phí phụ kiện (VNĐ) */
  costPrice: number;
  /** Cờ cảnh báo sắp hết vỏ chai */
  isLowStockAlert: boolean;
}

/**
 * Bản ghi nhật ký trừ kho ml & vỏ chai sau mỗi lần hoàn tất chiết
 */
export interface DecantDeductionLog {
  id: string;
  orderId: string;
  productId: string;
  productName: string;
  flaconId: string;
  batchCode: string;
  /** Số ml thực tế chiết giao khách (ví dụ: 10ml) */
  volumeExtractedMl: number;
  /** Lượng hao hụt bay hơi và tráng ống nghiệm (1.5% - ví dụ: 0.15ml) */
  evaporationLossMl: number;
  /** Tổng ml tinh dầu bị khấu trừ khỏi chai gốc = volumeExtractedMl + evaporationLossMl */
  totalJuiceDeductedMl: number;
  /** Kích thước vỏ chai bị trừ khỏi kho vỏ */
  vialSizeMl: number;
  /** Kỹ thuật viên thực hiện san chiết */
  technicianName: string;
  createdAt: string;
}
