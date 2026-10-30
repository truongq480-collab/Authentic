import {
  PromoCategoryOption,
  PromoVoucher,
  PromoProductDeal,
  RewardTier,
  PromoFaq,
} from '../../../app/features/promotions/models/promotion.model';

export const MOCK_PROMO_CATEGORIES: PromoCategoryOption[] = [
  { id: 'all', label: 'Tất Cả Khuyến Mãi (18)' },
  { id: 'decant', label: 'Deal Chiết Giờ Vàng' },
  { id: 'coffret', label: 'Hộp Quà Coffret Ưu Đãi' },
  { id: 'combo', label: 'Combo Đôi Hoàn Hảo' },
  { id: 'gifts', label: 'Quà Tặng Theo Mức Giá' },
];

export const MOCK_PROMO_VOUCHERS: PromoVoucher[] = [
  {
    code: 'PRIVE200K',
    categoryTag: 'ĐẶC QUYỀN HỘI VIÊN PRIVÉ',
    expiryDate: 'Vĩnh viễn hội viên',
    discountDisplay: '200.000đ',
    description: 'Voucher chào mừng 200.000₫ dành riêng cho thành viên mới gia nhập Authentic Privé Club.',
    usedPercentage: 92,
    remainingText: 'Độc quyền cho Bạn',
    isVipOnly: true,
  },
  {
    code: 'ELIXIR200',
    categoryTag: 'CHIẾT & FULLBOX',
    expiryDate: '30/11/2026',
    discountDisplay: '200.000đ',
    description: 'Giảm 200.000đ cho đơn hàng nước hoa chiết hoặc Fullbox từ 1.500.000đ.',
    usedPercentage: 68,
    remainingText: 'Sắp hết lượt',
  },
  {
    code: 'DISCOVERY15',
    categoryTag: 'DISCOVERY SET',
    expiryDate: '15/12/2026',
    discountDisplay: 'GIẢM 15%',
    description: 'Giảm 15% cho toàn bộ Bộ Sưu Tập Coffret Discovery Set (tối đa 400.000đ).',
    usedPercentage: 42,
    remainingText: 'Còn 58 lượt',
  },
  {
    code: 'VIPGOLD',
    categoryTag: 'VIP PRIVILÈGE',
    expiryDate: 'Vĩnh viễn VIP',
    discountDisplay: 'TẶNG NẾN 70G',
    description: 'Tặng 01 nến thơm cao cấp Grasse 70g cho đơn từ 4.000.000đ (Silver trở lên).',
    usedPercentage: 85,
    remainingText: 'Tự động áp dụng',
    isVipOnly: true,
  },
  {
    code: 'FREESHIP',
    categoryTag: 'VẬN CHUYỂN',
    expiryDate: '31/12/2026',
    discountDisplay: 'FREESHIP 2H',
    description: 'Miễn phí vận chuyển hỏa tốc 2H tại nội thành TP.HCM & HN từ 800.000đ.',
    usedPercentage: 100,
    remainingText: 'Toàn quốc',
  },
];

export const MOCK_PROMO_DEALS: PromoProductDeal[] = [
  {
    id: 'deal-mfk-540',
    brand: 'Maison Francis Kurkdjian',
    name: 'Baccarat Rouge 540 Extrait de Parfum',
    spec: 'Chiết 10ml Borosilicate • Vòi xịt Pháp',
    notes: 'Hương chính: Hạnh nhân đắng, Nghệ tây, Gỗ tuyết tùng, Long diên hương.',
    originalPrice: 1050000,
    salePrice: 890000,
    discountPercent: 15,
    badgeText: 'Deal Bán Chạy Nhất',
    badgeType: 'bestseller',
    giftBannerText: 'Tặng kèm vial 2ml Grand Soir nguyên seal',
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuB8S4QnnRJ80qrvrdK3-lG-yxwg7fBmtS_4iCRVuBjli8_LpzbYv5iB8EALWQl96Te_H-1bPk9W3jpp2OMbqpNqW19qOmHCop98ZQap81pZn3ynmAoAcOw99r4MQKXiH3hU0Cmv3QrsfqHgEjLQXEtZ0ubizdv5FKv7DySmxcXS7bnPv_VmfghEjHaHA1Q9-woG_Ny5i576Lk67PfQUaPtoKgZKr5OH0d9lTafUDCYOMDVatVgINRDAVg',
    category: 'decant',
  },
  {
    id: 'deal-creed-aventus',
    brand: 'The House of Creed',
    name: 'Creed Aventus Eau de Parfum',
    spec: 'Chiết 10ml Borosilicate • Tem bảo hành 100%',
    notes: 'Hương chính: Quả dứa khói, Cam Bergamot, Gỗ bạch dương, Rêu sồi.',
    originalPrice: 850000,
    salePrice: 690000,
    discountPercent: 19,
    badgeText: 'Số Lượng Có Hạn (Còn 7 ống)',
    badgeType: 'limited',
    giftBannerText: 'Batch chuẩn F-code mới nhất 2026',
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBIQ4UKHyuRkH7uTglD58l8zNSiAKpJuHs_ReyIBNzTq2FGi0UkBrPRu6obVQBOBWaVl9jC9r0IwpGwRejrSGpmg7pg-9copx_ufioAoc_qAUU2IcaSUgoB4fAqxSs8p48ieiAc4ZCZVnEs2WUWy6RXqdGHdz9cWjhaGjnnXCu3zNJZDE0Cuk2k26EMbgScc8kHylAgYh5-pfw-EnqDALav73TaYepAizmlge2YarzYK11310RU3ZbsHQ',
    category: 'decant',
  },
  {
    id: 'deal-lelabo-33',
    brand: 'Le Labo Grasse - New York',
    name: 'Le Labo Santal 33 Eau de Parfum',
    spec: 'Chiết 10ml Thủy Tinh Dày 2mm',
    notes: 'Hương chính: Gỗ đàn hương Úc, Da thuộc, Giấy cói, Hoa violet.',
    originalPrice: 720000,
    salePrice: 580000,
    discountPercent: 20,
    badgeText: 'Hot Trend Khứu Giác',
    badgeType: 'hot',
    giftBannerText: 'Độc quyền: In tên người nhận miễn phí lên nhãn',
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBHislbUjXEp5p3vXkNumuowrC3_io0re8SsWqGxrfnSPN6tn8OBIYHEGznXau9QtwA_v-ZURvrbNPkEZhUN6YcEs6jmaJs1bXxAHzDq3-SdTbbn4EjG0bIAihm9TcX_aAd8C1wH1qYjwWryl4MsFh2MYDkbGdb3ECbZzmsNFs3xIW2aZcXR0loR3g7W76vwAt_JtMRc_775LGnlnouSTTOX4R0xx_Ihiuwy7T6_AEQfnswdwfFhrvu5g',
    category: 'decant',
  },
  {
    id: 'deal-coffret-prive',
    brand: 'Curated Privé Set',
    name: "Discovery Coffret Privé 3 Mùi (MFK + Creed + Kilian)",
    spec: 'Bộ 3 Ống x 10ml (Tổng 30ml) • Hộp Quà Cao Cấp',
    notes: "Gồm: Baccarat Rouge 540 + Creed Aventus + Kilian Angels' Share.",
    originalPrice: 1350000,
    salePrice: 980000,
    discountPercent: 27,
    badgeText: 'Hộp Quà Sơn Mài',
    badgeType: 'giftset',
    giftBannerText: 'Tặng hộp gỗ sơn mài & khắc tên mạ vàng',
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDfzXTibiotWTCFsocbA34dWmyG2I4zPFt4besMAod3usTHdwwlEbJza6vCCJ4T7RcH2CmEr57FhtB2s8RrALzr9uv81N8fNAi1E2Rf6l8v7pHLRsPXLdKz00HkweehgnF6E8Am-rUsD2xqX5ZbSRlJySUHmYOADbDMG2G8b7Jzp2aNWZImPw8hiOJXYkaYkdTMBePxTBVv4hW9OjZ-s9Y2mZdcUTSzLQmvLJlf2F75eSan-geuhX3A0A',
    category: 'coffret',
  },
  {
    id: 'deal-kilian-angels-share',
    brand: 'Kilian Paris',
    name: "Kilian Angels' Share Eau de Parfum",
    spec: 'Chiết 10ml Hũ Thủy Tinh Pha Lê',
    notes: 'Hương chính: Rượu Cognac, Quế hồi, Đậu Tonka, Gỗ sồi ủ rơm.',
    originalPrice: 950000,
    salePrice: 790000,
    discountPercent: 17,
    badgeText: 'Ưu Đãi Mùa Lễ Hội',
    badgeType: 'festive',
    giftBannerText: 'Tặng kèm thiệp hương sáp ong ướp tinh dầu',
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAdv9WsBuiy4daGK3dsoX93I5nrDrnD5unNKw67FDMXuJfYjEKHBho8NB3nM5GCOOzWjwY5usXHGz27vfPmD7I6iisqv33moqOPYoxl_bjAfTd4SGBYT-l2DrX0p23riQumylxq195UZjtWG5i65UkctLGU8dG1zBjISRASqBvUoVj_5x9Qv54ERP29AcjNC-l6a5dZZBJ1gC8HckysHaXENjdsB4iPfgN8U8Bz7O9Tf_Bou7YGS5zdww',
    category: 'combo',
  },
  {
    id: 'deal-roja-elysium',
    brand: 'Roja Parfums London',
    name: 'Roja Elysium Pour Homme Parfum Cologne',
    spec: 'Chiết 10ml Nắp Khắc Logo Hoàng Gia',
    notes: 'Hương chính: Quả bưởi, Cỏ hương bài vetiver, Tiêu hồng, Xạ hương.',
    originalPrice: 1020000,
    salePrice: 850000,
    discountPercent: 17,
    badgeText: 'Bespoke Haute Parfum',
    badgeType: 'bespoke',
    giftBannerText: 'Giảm thêm 50k khi mua cùng ống thứ hai',
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBRhMphKcPx70oJe2hlVIPT-hhEdHffIW4FOPWLqEBZpPO8RXgo8GvcxQyvXowBQRnPINoB_vZZPMTIe-7jQmR_fNz-7aFi0SjPSwRhp5-7m0APZS_TA9l9j-7wBDNV7W6voMBsipCO8o7YfZTDH9i-i3HNoy-lx8wZi-rE1IyYHLhzrJ3QXD50pO48LwWH1qe-7W8eeu83L9vBjvq7ylX90tH_2xNpUi2yEVMX8KhJ9O4Qe9sb44AbJg',
    category: 'gifts',
  },
];

export const MOCK_REWARD_TIERS: RewardTier[] = [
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

export const MOCK_PROMO_FAQS: PromoFaq[] = [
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

export const MOCK_PROMO_RULES: string[] = [
  '1. Chương trình Private Sale tháng này áp dụng từ 00:00 ngày đầu tháng đến 23:59 ngày kết thúc chiến dịch hoặc đến khi hết số lượng quà tặng dự kiến.',
  '2. Mã giảm giá không có giá trị quy đổi thành tiền mặt và không chuyển nhượng cho bên thứ ba.',
  '3. Trong trường hợp hủy hoặc hoàn đơn, số lượng voucher đã dùng sẽ được tự động hoàn lại vào ví tài khoản thành viên trong vòng 24 giờ làm việc.',
  '4. Mọi quyết định cuối cùng về tranh chấp liên quan đến chính sách ưu đãi thuộc về Ban Giám Đốc AUTHENTIC Haute Parfumerie Việt Nam.',
];
