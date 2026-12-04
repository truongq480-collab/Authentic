/**
 * @file cart-page.model.ts
 * @description Model riêng cho màn hình Giỏ hàng chi tiết (/cart):
 * gom nhóm nhiều dung tích của cùng 1 sản phẩm vào 1 thẻ và trạng thái popup phản hồi có Hoàn tác.
 */

import { CartItem } from '../../../core/models/cart.model';
import { PerfumeVariant, Product } from '../../../core/models/product.model';
import { AvailableVoucher } from '../../../core/services/cart.service';

/** Một thẻ sản phẩm gom nhóm chứa từ 1 đến nhiều dòng dung tích trong giỏ hàng */
export interface CartProductGroup {
  productId: string;
  product: Product;
  items: CartItem[];
  variants: PerfumeVariant[];
  isAllSelected: boolean;
  isPartiallySelected: boolean;
}

export type CartToastKind = 'success' | 'info' | 'error';

/** Trạng thái popup thông báo góc dưới-phải trên trang /cart */
export interface CartToastState {
  id: number;
  message: string;
  kind: CartToastKind;
  undoItem?: CartItem;
}

/** Dữ liệu hiển thị từng mã Voucher trong Popup Modal giữa màn hình */
export interface CartVoucherModalItem {
  voucher: AvailableVoucher;
  eligible: boolean;
  reason: string;
  discountAmount: number;
  badgeText: string;
  remainingCount: number | null;
  isSelected: boolean;
}
