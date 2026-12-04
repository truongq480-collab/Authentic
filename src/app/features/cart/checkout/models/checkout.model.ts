/**
 * @file checkout.model.ts
 * @description Models & Presets cho trang Thanh Toán & Quà Tặng Bespoke (chuẩn cấu trúc AGENTS.md).
 */

import { CartItem } from '../../../../core/models/cart.model';
import { Product } from '../../../../core/models/product.model';

export interface CheckoutWardOption {
  code: string;
  name: string;
  label: string;
  districtName: string;
}

export interface CheckoutProductGroup {
  productId: string;
  product: Product;
  items: CartItem[];
  totalQuantity: number;
  totalSubtotal: number;
}

export interface CardOccasionPreset {
  id: string;
  name: string;
  icon: string;
  defaultRecipient: string;
  defaultSender: string;
  defaultMessage: string;
}

export const CARD_OCCASION_PRESETS: CardOccasionPreset[] = [
  {
    id: 'BIRTHDAY',
    name: 'Sinh Nhật',
    icon: 'cake',
    defaultRecipient: '',
    defaultSender: '',
    defaultMessage: 'Kính chúc tuổi mới luôn kiêu sa, tỏa sáng rực rỡ và đắm chìm trong hương thơm quyến rũ bất tận!',
  },
  {
    id: 'ANNIVERSARY',
    name: 'Kỷ Niệm Tình Yêu',
    icon: 'favorite',
    defaultRecipient: 'Em Yêu',
    defaultSender: 'Anh',
    defaultMessage: 'Kỷ niệm ngày bên nhau. Mong từng nốt hương nồng nàn này sẽ lưu giữ những khoảnh khắc ngọt ngào nhất của đôi mình!',
  },
  {
    id: 'PARTNER_THANKS',
    name: 'Tri Ân Đối Tác',
    icon: 'handshake',
    defaultRecipient: 'Quý Đối Tác',
    defaultSender: 'Ban Giám Đốc',
    defaultMessage: 'Kính chúc Quý Đối Tác luôn thịnh vượng, hanh thông và gặt hái nhiều thành công rực rỡ!',
  },
  {
    id: 'ROMANCE_VALENTINE',
    name: 'Lãng Mạn & Hẹn Hò',
    icon: 'loyalty',
    defaultRecipient: 'Nàng Thơ',
    defaultSender: 'Người Thương',
    defaultMessage: 'Gửi tặng nàng hương thơm tinh tế nhất, tựa như vẻ đẹp kiêu hãnh và dịu dàng trong mắt anh.',
  },
  {
    id: 'CUSTOM',
    name: 'Lời Chúc Riêng',
    icon: 'edit_note',
    defaultRecipient: 'Bạn Thân',
    defaultSender: 'Mình',
    defaultMessage: 'Món quà đặc biệt dành riêng cho bạn. Chúc bạn luôn rạng rỡ và tràn đầy cảm hứng mỗi ngày!',
  },
];
