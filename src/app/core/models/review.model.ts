/**
 * @file review.model.ts
 * @description Global Data Model cho Đánh giá & Ảnh feedback khách hàng (Verified Reviews).
 * Tuân thủ nghiêm ngặt Quy chuẩn Thư mục Models trong AGENTS.md.
 */

/** Bản ghi ảnh phản hồi chuẩn ERD Bảng 3.6 `review_image` */
export interface ReviewImageItem {
  id: string;
  reviewId: string;
  link: string;
  sortOrder: number;
}

export interface CustomerReview {
  id: string;
  rating: number;

  /** Thông tin người đánh giá */
  userId?: string;
  userName?: string;
  userAvatar?: string;

  /** Khóa ngoại liên kết */
  productId?: string;
  orderDetailId?: string;

  /** Nội dung nhận xét & ảnh feedback */
  comment?: string;
  images?: string[];
  /** Danh sách ảnh phản hồi chuẩn ERD 3.6 đã sắp theo `sortOrder` */
  reviewImages?: ReviewImageItem[];
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;

  /** Dung tích mua được lấy từ order_details.volume_ml */
  purchasedVolumeMl?: number;
  variantPurchased?: string;

  /** Các trường tương thích UI Presentation */
  author?: string;
  role?: string;
  date?: string;
  title?: string;
  content?: string;
  verified?: boolean;
  avatarLetter?: string;
  hasPhoto?: boolean;
  photos?: string[];
}
