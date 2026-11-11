/**
 * @file promotions.constant.ts
 * @description Master data & UI constants cho phân hệ Khuyến Mãi & Đặc Quyền Privé Club
 */

import {
  PromoCategoryOption,
  PromoProductDeal,
  RewardTier,
  PromoFaq,
} from '../models/promotion.model';

export const PROMO_CATEGORIES: PromoCategoryOption[] = [
  { id: 'all', label: 'Tất Cả Khuyến Mãi (18)' },
  { id: 'decant', label: 'Deal Chiết Giờ Vàng' },
  { id: 'coffret', label: 'Hộp Quà Coffret Ưu Đãi' },
  { id: 'combo', label: 'Combo Đôi Hoàn Hảo' },
  { id: 'gifts', label: 'Quà Tặng Theo Mức Giá' },
];

export const PROMO_DEALS: PromoProductDeal[] = [];

export const PROMO_REWARD_TIERS: RewardTier[] = [
  {
    step: 'Mốc 01',
    minOrderValue: 1000000,
    icon: 'local_mall',
    benefits: [
      'Miễn phí vận chuyển hỏa tốc toàn quốc.',
      '01 Ống thử 2ml Niche ngẫu nhiên chính hãng.',
      'Thiệp thư cảm ơn phong ấn sáp nến thủ công.',
    ],
    footerNote: 'Quà tặng tiêu chuẩn',
  },
  {
    step: 'Mốc 02',
    minOrderValue: 2500000,
    icon: 'hotel_class',
    benefits: [
      'Toàn bộ quyền lợi quà tặng Mốc 1.',
      '01 Ống Decant 5ml Borosilicate vòi xịt vàng 18K (trị giá 450.000đ).',
      'Túi nhung du lịch cao cấp bảo vệ nước hoa.',
    ],
    footerNote: 'Tặng phẩm trị giá 450K',
  },
  {
    step: 'Mốc 03',
    minOrderValue: 5000000,
    icon: 'workspace_premium',
    benefits: [
      'Toàn bộ quyền lợi quà tặng Mốc 2.',
      '01 Nến thơm thủ công tinh dầu Grasse 150g (cháy 36h) trị giá 950.000đ.',
      'Thư mời thử mùi riêng tại Salon Privé dành cho 2 người.',
    ],
    footerNote: 'Tặng phẩm trị giá 1.400K',
  },
  {
    step: 'Mốc 04',
    minOrderValue: 10000000,
    icon: 'diamond',
    benefits: [
      'Toàn bộ quyền lợi quà tặng Mốc 3.',
      '01 Chai Fullbox 50ml Niche giới hạn do Giám đốc khứu giác chọn riêng.',
      'Dịch vụ khắc tên mạ vàng 24K cá nhân hóa miễn phí lên thân chai.',
    ],
    footerNote: 'Tặng chai Fullbox Niche',
    isHighestTier: true,
  },
];

export const PROMO_FAQS: PromoFaq[] = [
  {
    id: 1,
    question: 'Có được cộng dồn voucher khuyến mãi với mã hội viên không?',
    answer:
      'Mỗi đơn hàng quý khách được áp dụng 01 mã giảm giá trực tiếp (VD: ELIXIR200 hoặc DISCOVERY15). Tuy nhiên, các mã freeship và chính sách quà tặng theo bậc thang giá trị đơn hàng (Tier Rewards) sẽ được áp dụng tự động đồng thời mà không bị giới hạn.',
  },
  {
    id: 2,
    question: 'Hạn sử dụng và dung tích của các sản phẩm chiết tặng kèm?',
    answer:
      'Tất cả ống chiết 2ml hay 5ml tặng kèm đều được san chiết trong môi trường vô trùng tiêu chuẩn phòng lab, sử dụng bình thủy tinh Borosilicate chịu nhiệt. Hạn sử dụng tối ưu là 24 tháng kể từ ngày san chiết in trên nhãn niêm phong.',
  },
  {
    id: 3,
    question: 'Chính sách đổi trả sản phẩm trong chương trình khuyến mãi?',
    answer:
      'Các sản phẩm chiết hoặc hộp quà khuyến mãi vẫn được áp dụng chính sách đổi trả trong vòng 48 giờ nếu có lỗi bể vỡ do vận chuyển hoặc vòi xịt không hoạt động. Quý khách vui lòng quay video khi khui kiện hàng để Concierge hỗ trợ nhanh nhất.',
  },
  {
    id: 4,
    question: 'Thời gian giao hàng hỏa tốc trong các ngày diễn ra sự kiện?',
    answer:
      'Tại TP. Hồ Chí Minh và Hà Nội, đơn hàng đặt trước 17:00 sẽ được giao hỏa tốc bằng ô tô có kiểm soát nhiệt độ trong vòng 2 giờ. Các tỉnh thành khác sẽ nhận hàng qua đối tác chuyển phát nhanh đặc biệt trong 24h - 48h.',
  },
];

export const PROMO_RULES: string[] = [
  '1. Chương trình Private Sale tháng này áp dụng từ 00:00 ngày đầu tháng đến 23:59 ngày kết thúc chiến dịch hoặc đến khi hết số lượng quà tặng dự kiến.',
  '2. Mã giảm giá không có giá trị quy đổi thành tiền mặt và không chuyển nhượng cho bên thứ ba.',
  '3. Trong trường hợp hủy hoặc hoàn đơn, số lượng voucher đã dùng sẽ được tự động hoàn lại vào ví tài khoản thành viên trong vòng 24 giờ làm việc.',
  '4. Mọi quyết định cuối cùng về tranh chấp liên quan đến chính sách ưu đãi thuộc về Ban Giám Đốc AUTHENTIC Haute Parfumerie Việt Nam.',
];

