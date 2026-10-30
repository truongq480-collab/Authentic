/**
 * @file knowledge.constant.ts
 * @description UI Constants & Master data cho Cẩm Nang Kiến Thức Nước Hoa Tinh Hoa (Atelier Journal)
 */

import {
  CategoryOption,
  QuickMetric,
  SpotlightArticle,
  KnowledgePillar,
  AuthFakePoint,
  RelatedDecantProduct,
} from '../models/knowledge.model';

export const DEFAULT_SPOTLIGHT_ARTICLE: SpotlightArticle = {
  badge: 'Chuyên Đề Mùi Hương',
  categoryTag: 'Cẩm Nang Lưu Hương',
  readTime: 'Đọc trong 5 phút',
  title: 'Bí Quyết Xịt Nước Hoa Lưu Hương Suốt Cả Ngày: Vị Trí Vàng & Kỹ Thuật Layering Đỉnh Cao',
  lead: 'Khám phá cấu trúc rào cản lipid biểu bì và nghệ thuật phân tầng hương thơm giữa kem dưỡng trung tính với các nốt trầm xạ hương bền lâu.',
  takeawayPoints: [
    'Quy tắc dưỡng ẩm bằng lotion không mùi trước 90 giây khi xịt.',
    '3 tọa độ nhiệt lý tưởng thay thế cho cổ tay bị ma sát.',
    'Kỹ thuật "Layering" phân lớp: Gourmand hòa quyện Woody.',
  ],
  author: {
    name: 'Hoàng Yến',
    role: 'Senior Fragrance Sommelier • AUTHENTIC',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=300&auto=format&fit=crop',
  },
  image: 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?q=80&w=800&auto=format&fit=crop',
  slug: 'bi-quyet-xit-nuoc-hoa-luu-huong-suot-ngay',
};

export const KNOWLEDGE_CATEGORIES: CategoryOption[] = [
  { id: 'all', label: 'Tất cả bài viết' },
  { id: 'guide-sillage', label: 'Cẩm nang dùng & lưu hương' },
  { id: 'decant-preservation', label: 'Bảo quản nước hoa chiết' },
  { id: 'review-battle', label: 'Review & Phân tích mùi hương' },
  { id: 'trends-2025', label: 'Xu hướng hương thơm 2025' },
  { id: 'auth-fake', label: 'Phân biệt thật giả (Auth vs Fake)' },
];

export const QUICK_METRICS: QuickMetric[] = [
  { value: '120+', label: 'Bài viết chuyên sâu' },
  { value: '100%', label: 'Kiểm chứng chuyên gia' },
  { value: '45.000+', label: 'Độc giả thường kỳ' },
  { value: '24h', label: 'Bí kíp lưu hương' },
];

export const KNOWLEDGE_PILLARS: KnowledgePillar[] = [
  {
    id: 'PILLAR-01',
    categoryBadge: 'Kỹ thuật xịt',
    readTime: '6 phút đọc',
    highlightTag: '12h+ Sillage',
    title: 'Hướng dẫn xịt nước hoa lưu hương trên 12 tiếng không bị đau đầu',
    description:
      'Tránh tình trạng ngạt mùi, mệt óc bằng cách điều tiết tỷ lệ cồn bốc hơi. Làm chủ vị trí điểm mạch, lớp khóa ẩm vô hình và nghệ thuật ghim hương bền vững trên sớ vải dệt.',
    image:
      'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?q=80&w=800&auto=format&fit=crop',
    type: 'breakdown',
    breakdownItems: [
      { label: 'Điểm Mạch Vàng:', value: 'Sau gáy, xương quai xanh' },
      { label: 'Khóa Ẩm:', value: 'Ceramide / Vaseline tinh khiết' },
      { label: 'Len / Dạ:', value: 'Lưu giữ nốt Base suốt 48h' },
    ],
    actionText: 'Xem trọn bộ bí kíp →',
    slug: 'huong-dan-xit-nuoc-hoa-luu-huong-12-tieng',
  },
  {
    id: 'PILLAR-02',
    categoryBadge: 'Bảo quản Decant',
    readTime: '8 phút đọc',
    highlightTag: 'Kín khí tuyệt đối',
    title: 'Cách bảo quản chai nước hoa chiết không bị bay hơi hay biến đổi mùi',
    description:
      'Tại sao chai chiết 10ml hay bị chua nốt Top? Kiểm soát hiện tượng oxy hóa tự do, chọn nhiệt độ lưu kho tối ưu và bí quyết bọc ren teflon chuẩn phòng lab.',
    image:
      'https://images.unsplash.com/photo-1547887537-6158d64c35b3?q=80&w=800&auto=format&fit=crop',
    type: 'dos-donts',
    breakdownItems: [
      { label: 'Nhiệt độ tối ưu:', value: '18°C – 22°C (Khô thoáng)' },
      { label: 'Kẻ thù số 1:', value: 'Cốp xe & Nhà tắm ẩm', isWarning: true },
      { label: 'Tuổi thọ Decant:', value: 'Tốt nhất trong 6 - 9 tháng' },
    ],
    actionText: 'Xem kỹ thuật chiết →',
    slug: 'cach-bao-quan-nuoc-hoa-chiet-khong-bay-hoi',
  },
  {
    id: 'PILLAR-03',
    categoryBadge: 'So Sánh & Review',
    readTime: '10 phút đọc',
    highlightTag: 'Đại chiến Gỗ Niche',
    title: 'Đại chiến hương gỗ: Đánh giá chi tiết Le Labo Santal 33 vs Tom Ford Oud Wood',
    description:
      'Hai tượng đài phong cách gỗ quyến rũ bậc nhất lịch sử hiện đại. Ai là người chiến thắng về độ tỏa sillage, chiều sâu cảm xúc và khí chất người mặc?',
    image:
      'https://images.unsplash.com/photo-1523293182086-7651a899d37f?q=80&w=800&auto=format&fit=crop',
    type: 'comparison',
    comparisonBars: [
      {
        title: 'Santal 33 (Gỗ Đàn Hương • Phóng Khoáng)',
        score: '9.2/10',
        percentage: 92,
        colorType: 'primary',
      },
      {
        title: 'Oud Wood (Trầm Hương • Sang Trọng Cổ Điển)',
        score: '8.8/10',
        percentage: 88,
        colorType: 'tertiary',
      },
    ],
    actionText: 'Đọc bài đối đầu →',
    slug: 'so-sanh-le-labo-santal-33-vs-tom-ford-oud-wood',
  },
];

export const AUTH_FAKE_POINTS: AuthFakePoint[] = [
  {
    step: '01',
    title: 'Batch Code & Đáy Chai',
    description:
      'Mã khắc laser sắc nét ở đáy chai phải trùng khớp hoàn toàn 100% với ký tự dập nổi trên vỏ hộp giấy. Không lem mực, không cạo sửa.',
    tip: 'Check được tại CheckFresh / Cosmetic',
  },
  {
    step: '02',
    title: 'Vòi Xịt & Ống Dẫn Hương',
    description:
      'Vòi xịt chính hãng tạo ra làn sương mù cực mịn diện rộng (micro-mist). Ống dẫn hương trong suốt, mỏng manh như tơ, chạm sát đáy flacon.',
    tip: 'Hàng Fake ống đục to, phụt tia nước',
  },
  {
    step: '03',
    title: 'Nắp Nam Châm & Trọng Lượng',
    description:
      'Với Roja, Chanel hay Dior Privee, nắp nam châm hít xoay tự động về đúng phương logo. Trọng lượng nắp kim loại cầm đầm tay, nguyên khối.',
    tip: 'Âm thanh hít thanh thoát, dứt khoát',
  },
  {
    step: '04',
    title: 'Màu Tinh Dầu & Bọt Khí',
    description:
      'Lắc nhẹ chai: bọt khí của nước hoa chính hãng tan trong 10-12 giây. Tinh dầu cao cấp trong vắt, không vẩn đục hay cặn hóa chất hữu cơ.',
    tip: 'Độ chuyển tầng hương rõ nét sau 30p',
  },
];

export const RELATED_DECANTS: RelatedDecantProduct[] = [
  {
    id: 'DECANT-SANTAL33',
    name: 'Le Labo Santal 33',
    typeText: 'Chai chiết 10ml cao cấp',
    price: 790000,
    image: 'https://images.unsplash.com/photo-1547887537-6158d64c35b3?q=80&w=800&auto=format&fit=crop',
    slug: 'le-labo-santal-33',
  },
  {
    id: 'DECANT-OUDWOOD',
    name: 'Tom Ford Oud Wood',
    typeText: 'Chai chiết 10ml cao cấp',
    price: 750000,
    image: 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?q=80&w=800&auto=format&fit=crop',
    slug: 'tom-ford-oud-wood',
  },
  {
    id: 'DECANT-AVENTUS',
    name: 'Creed Aventus Millésime',
    typeText: 'Chai chiết 10ml cao cấp',
    price: 850000,
    image: 'https://images.unsplash.com/photo-1523293182086-7651a899d37f?q=80&w=800&auto=format&fit=crop',
    slug: 'creed-aventus',
  },
];
