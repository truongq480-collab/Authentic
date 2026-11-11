/**
 * @file home.model.ts
 * @description Định nghĩa các interface và dữ liệu tĩnh cho trang chủ (Home Feature).
 * Thiết kế theo phong cách Haute Parfumerie thủ công (Artisanal Craftsmanship),
 * loại bỏ hoàn toàn các cấu trúc rập khuôn kiểu AI (no AI tells, no generic buzzwords).
 */

/**
 * Mục cam kết thủ công của xưởng chiết (Atelier Commitment)
 */
export interface AtelierCraftPerk {
  id: string;
  title: string;
  detail: string;
  provenance: string;
}

/**
 * Tiêu điểm không gian khứu giác
 */
export interface CategorySpotlight {
  id: string;
  name: string;
  tag?: string;
  subtitle: string;
  countCta: string;
  image: string;
  queryParam: Record<string, string>;
}

/**
 * Thông tin chi tiết một chai nước hoa tuyển chọn cùng ghi chú thẩm hương chân thực
 */
export interface BestsellerProduct {
  id: string;
  name: string;
  brand: string;
  notes: string;
  rating: number;
  reviewCount: number;
  image: string;
  badges: string[];
  scentFamily: 'woody' | 'amber' | 'fresh' | 'all';
  decantLabel: string;
  decantPrice: number;
  fullboxLabel: string;
  fullboxPrice: number;
  /** Lời khuyên thẳng thắn của chuyên gia, bao gồm cả điểm kén mũi nếu có */
  honestWarning?: string;
  /** Độ bám tỏa thực tế trên da người */
  wearPerformance?: {
    longevity: string;
    sillage: string;
    bestOccasion: string;
  };
  /** 3 tầng hương chi tiết */
  scentPyramid?: {
    top: string;
    heart: string;
    base: string;
  };
  isFavorite?: boolean;
}

/**
 * Nhà nước hoa đối tác
 */
export interface BrandShowcaseItem {
  id: string;
  name: string;
  sub: string;
  count: string;
}

/**
 * Nhật ký ca làm việc thực tế tại phòng chiết vô trùng trong ngày (The Daily Atelier Logbook)
 */
export interface AtelierLogEntry {
  dateFormatted: string;
  shiftTime: string;
  labTemperature: string;
  labHumidity: string;
  masterDecanter: string;
  masterDecanterRole: string;
  batchRecords: {
    bottleName: string;
    brand: string;
    batchCode: string;
    originVolume: string;
    flaconsSealedCount: number;
  }[];
  extractionMethod: string;
  craftNotes: string;
}

/**
 * Khảo sát đàm hương thân mật cùng Sommelier (Human-guided Consultation)
 */
export interface SommelierStep {
  stepIndex: number;
  question: string;
  helper: string;
  options: {
    id: string;
    label: string;
    sublabel: string;
    familyKey: 'woody' | 'amber' | 'fresh';
  }[];
}

/**
 * Cảm nhận từ khách hàng thực tế kèm bối cảnh sử dụng
 */
export interface CustomerStory {
  author: string;
  location: string;
  purchasedProduct: string;
  story: string;
  avatar: string;
  verifiedPurchaseDate: string;
}

// ----------------------------------------------------------------------------
// DỮ LIỆU TĨNH: NGUYÊN BẢN & MANG ĐẬM TÍNH THỦ CÔNG
// ----------------------------------------------------------------------------

/**
 * 4 Bảo chứng từ bàn tay nghệ nhân phòng chiết
 */
export const HOME_CRAFT_PERKS: AtelierCraftPerk[] = [
  {
    id: 'perk-syringe',
    title: 'Rút Xi-Lanh Kín Áp Suất',
    detail: 'Không xịt phễu hở làm bay hơi cồn và đứt gãy nốt đầu. Tinh dầu đi thẳng từ chai gốc vào ống chiết.',
    provenance: 'Quy chuẩn phòng vô trùng Class 100',
  },
  {
    id: 'perk-batch',
    title: 'Minh Bạch Batch Code Gốc',
    detail: 'Mỗi ống chiết 10ml đều ghi rõ số lô sản xuất (Batch Code) và ngày chiết trực tiếp trên tem chai.',
    provenance: 'Đối chiếu trực tiếp với chai mẹ',
  },
  {
    id: 'perk-uv-glass',
    title: 'Thủy Tinh Tráng UV Kháng Quang',
    detail: 'Vỏ chai chiết chuyên dụng phủ lớp cản tia cực tím, chống biến đổi tinh dầu khi mang theo hàng ngày.',
    provenance: 'Vỏ flacon nhập khẩu tiêu chuẩn châu Âu',
  },
  {
    id: 'perk-fullbox-rebate',
    title: 'Bảo Lưu 100% Giá Chiết Lên Full',
    detail: 'Nếu quyết định mua chai nguyên bản trong 30 ngày, chúng tôi khấu trừ 100% tiền chai chiết đã mua.',
    provenance: 'Đặc quyền trải nghiệm không rủi ro',
  },
];

/**
 * 4 Danh mục phong cách thưởng hương
 */
export const HOME_CATEGORIES: CategorySpotlight[] = [
  {
    id: 'cat-nam',
    name: 'Khí Chất Nam Quyền Lực',
    subtitle: 'Gỗ Tuyết Tùng Hun Khói, Trầm Hương, Da Thuộc Cổ Điển',
    countCta: 'Xem 48 tác phẩm',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDMR9HPrLOU_U6TnRH4Tg5DPTlsn7pAqPACbwCSmjp_FaEe85fFTZj0ymYGE-JH_jqdb9z9dqXi8A9d_VRjToyuZuKKgVsWHQ9sDRDfnbdrUXxjlZnyrShmNpeyli9psocC24siAEN3-HqziOLGAMIuvPvRt-zLkkbCNUA2pL-4JwqARy5tzsQEqqzLdWZJEFQKZCg6_b33D_sY4j4uG3PR2eMd6iyH4M_BYiSPzTNpJZs2OJrocj8j8w',
    queryParam: { gender: 'Nam' },
  },
  {
    id: 'cat-nu',
    name: 'Kiêu Kỳ & Bí Ẩn Nữ',
    subtitle: 'Hoa Huệ Đỏ Ban Đêm, Vani Rượu Bourbon, Hoa Diên Vĩ Grasse',
    countCta: 'Xem 56 tác phẩm',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDpWPld4JaUKcT4hO7-mGy3LWUyHTLq_Vk0hyMvhSYxWNW0PCV4YHdWvkOzV_o3Ask_UkC0J7sHkyIPxZoImqL9Ezn-LTtuxn8C3LmVDGNq967XDO_AZUQx-wKk2LVzF7L2WlzfKe9j14Grjjy3y1cfsFLS0pxdEpCCsVLuNUefWykZPjnh79q-4-1YRastL90Lku0VBEE66Df3qP2mGoRRukPcWoSRLS8boEQJJ5XrGbbeGjAYOy3KkA',
    queryParam: { gender: 'Nữ' },
  },
  {
    id: 'cat-unisex',
    name: 'Hơi Thở Tự Do Unisex',
    subtitle: 'Cam Bergamot Calabria, Đàn Hương Úc, Khoáng Muối Biển',
    countCta: 'Xem 39 tác phẩm',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuC0_OFlIO-qLiFwKpzdnbMv7EqYVal9COYhlER8oIETois2BY4Fz7BwfkpfkvlVTmBxiQPk0VDnWH1AANGmQ7pKp3L6wIWl1jhngxCJtQLqXcRWjCMYBbghsH22XgyxedG2qCSE3Ph6Ctozr1syjmHoU4ei9brkWKxESenbFbs6ui5qriaId7iRx8Eupm54MmK4Bbt4eLVxxodGFESa8qqI5C1X7VVJfiUnl1Cpom3Q53zpgkEMmtI6Hg',
    queryParam: { gender: 'Unisex' },
  },
  {
    id: 'cat-haute',
    name: 'Kiệt Tác Niche Hiếm Có',
    subtitle: 'Tuyển tập giới hạn từ Roja Dove, Clive Christian, Xerjoff',
    countCta: 'Xem 24 tác phẩm',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuD9aGjpgrv43RDLM_fEP_HhELHYKzrELZfFUeSEFn28hYYuXzT-nm2L8OCRnIg1aaVI5RpR4iE7GXL3g0lsaz4CMRkBf3dUM6Uj6ovcxw1Dc1zTAd9D4X1sbA1uOBBZ_9zqIMoYCeMJF-XWkvyYPKF4oJsFrnXtKS_-Be63bOAxR8FjHKo2bXqBkOdsPxFysdqPbuVDKTzimxi0xrsKZ11P9M-jYTQmKdRkykgd40KYAR6Iy0i3qD_eNg',
    queryParam: { concentration: 'Extrait de Parfum' },
  },
];

/**
 * Danh sách sản phẩm tiêu biểu với lời bình và cảnh báo nốt hương kén mũi thực tế
 */
export const HOME_BESTSELLERS: BestsellerProduct[] = [];

/**
 * Các nhà điều chế danh tiếng
 */
export const HOME_BRANDS: BrandShowcaseItem[] = [];

/**
 * 3 Bước đàm hương tự nhiên cùng Sommelier (không dùng thuật toán AI khô khan)
 */
export const SOMMELIER_CONVERSATION_STEPS: SommelierStep[] = [
  {
    stepIndex: 1,
    question: 'Bạn muốn mùi hương này đồng hành cùng bạn trong khoảnh khắc nào?',
    helper: 'Một mùi hương tinh tế luôn bắt đầu từ cảm xúc và bối cảnh sử dụng thật.',
    options: [
      {
        id: 'opt-office',
        label: 'Không gian làm việc & Ký kết đối tác',
        sublabel: 'Cần sự tự tin, lịch lãm, không gây gắt mũi cho người đối diện',
        familyKey: 'woody',
      },
      {
        id: 'opt-date',
        label: 'Buổi hẹn hò lãng mạn hoặc tiệc đêm',
        sublabel: 'Ấm áp, cuốn hút, để lại vệt hương khó quên khi lướt qua',
        familyKey: 'amber',
      },
      {
        id: 'opt-daily',
        label: 'Tự thưởng cho bản thân mỗi ngày',
        sublabel: 'Tươi mát, thanh khiết, thư thái như một chuyến dạo chơi bờ biển',
        familyKey: 'fresh',
      },
    ],
  },
  {
    stepIndex: 2,
    question: 'Tông nốt hương nào khiến tâm hồn bạn thấy bình yên nhất?',
    helper: 'Khứu giác là giác quan liên kết mạnh nhất với vùng ký ức nguyên sơ của bạn.',
    options: [
      {
        id: 'opt-note-wood',
        label: 'Gỗ tuyết tùng hun khói, Đàn hương & Da thuộc',
        sublabel: 'Trầm lặng, vững chãi, mang hơi ấm của sách cũ và lò sưởi mùa đông',
        familyKey: 'woody',
      },
      {
        id: 'opt-note-amber',
        label: 'Rượu Cognac, Hổ phách, Vani & Quế ấm',
        sublabel: 'Ngọt ngào sâu lắng, quyến rũ và khơi gợi cảm xúc say mê',
        familyKey: 'amber',
      },
      {
        id: 'opt-note-fresh',
        label: 'Cam Bergamot, Muối biển & Xạ hương trắng',
        sublabel: 'Sảng khoái, trong trẻo như làn gió sớm mai trên vách đá',
        familyKey: 'fresh',
      },
    ],
  },
];

/**
 * Những câu chuyện khách hàng thực tế (Human Stories)
 */
export const HOME_CUSTOMER_STORIES: CustomerStory[] = [];

// ----------------------------------------------------------------------------
// BÍ DANH TƯƠNG THÍCH (BACKWARD COMPATIBILITY ALIASES)
// ----------------------------------------------------------------------------
export interface HeroPerk {
  icon: string;
  title: string;
  desc: string;
}

export const HOME_HERO_PERKS: HeroPerk[] = HOME_CRAFT_PERKS.map((p) => ({
  icon: p.id === 'perk-syringe' ? 'vaccines' : p.id === 'perk-batch' ? 'verified' : p.id === 'perk-uv-glass' ? 'psychology' : 'bolt',
  title: p.title,
  desc: p.detail,
}));

export interface ScienceBentoItem {
  icon: 'gavel' | 'sanitizer' | 'view_column' | 'published_with_changes';
  title: string;
  desc: string;
}

export const HOME_SCIENCE_PILLARS: ScienceBentoItem[] = [
  {
    icon: 'sanitizer',
    title: 'Rút Xi-Lanh Kín Áp Suất',
    desc: 'Không xịt phễu hở làm bay hơi cồn và đứt gãy nốt đầu. Tinh dầu đi thẳng từ chai gốc vào ống chiết.',
  },
  {
    icon: 'gavel',
    title: 'Bảo Lưu 100% Lên Fullbox',
    desc: 'Khấu trừ toàn bộ tiền chai chiết 10ml khi quý khách quyết định nâng cấp lên chai nguyên bản trong 30 ngày.',
  },
  {
    icon: 'view_column',
    title: 'Minh Bạch Batch Code Gốc',
    desc: 'Mỗi ống chiết 10ml đều ghi rõ số lô sản xuất (Batch Code) và ngày chiết đối chiếu trực tiếp chai mẹ.',
  },
  {
    icon: 'published_with_changes',
    title: 'Thủy Tinh Kháng UV',
    desc: 'Vỏ flacon nhập khẩu tiêu chuẩn châu Âu chống oxy hóa và rò rỉ tinh dầu khi mang theo hàng ngày.',
  },
];

export interface CustomerTestimonial {
  author: string;
  role: string;
  productBadge: string;
  quote: string;
  avatar: string;
}

export const HOME_TESTIMONIALS: CustomerTestimonial[] = HOME_CUSTOMER_STORIES.map((s) => ({
  author: s.author,
  role: s.location,
  productBadge: s.purchasedProduct,
  quote: s.story,
  avatar: s.avatar,
}));

