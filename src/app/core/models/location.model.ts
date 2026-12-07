/**
 * @file location.model.ts
 * @description Định nghĩa mô hình dữ liệu Đơn vị Hành chính Việt Nam 2 cấp (Tỉnh/Thành, Phường/Xã)
 * Hỗ trợ tiêu chuẩn cập nhật sắp xếp & sáp nhập địa giới hành chính theo Nghị quyết Quốc hội 2023 - 2025.
 */

export interface AdministrativeWard {
  /** Mã định danh bưu chính / hành chính */
  code: string;
  /** Tên chính thức sau sáp nhập (Ví dụ: 'Phường 9', 'Phường An Khánh') */
  name: string;
  /** Chú thích gợi ý tên cũ trước sáp nhập để khách hàng dễ nhận diện (Ví dụ: 'Gồm P.9 & P.10 cũ') */
  legacyHint?: string;
  /** Đánh dấu đơn vị hành chính mới thành lập sau đợt sáp nhập */
  isMerged?: boolean;
}

export interface AdministrativeProvince {
  /** Mã tỉnh/thành */
  code: string;
  /** Tên tỉnh/thành phố trực thuộc trung ương */
  name: string;
  /** Danh sách các phường/xã trực thuộc */
  wards: AdministrativeWard[];
}
