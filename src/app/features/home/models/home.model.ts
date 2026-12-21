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
  route?: string;
  queryParam: Record<string, string>;
}

import type { PerfumeVariant } from '../../../core/models/product.model';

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
  /** Giá thấp nhất và cao nhất trong các biến thể dung tích */
  minPrice?: number;
  maxPrice?: number;
  /** Danh sách biến thể dung tích thật (2, 5, 10, 20ml, Fullbox) dùng cho khay Quick-Add 1:3 */
  variants?: PerfumeVariant[];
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
    title: 'Chiết Kín Khí Giữ Mùi',
    detail: 'Không xịt phễu hở làm bay hơi cồn và đứt gãy nốt đầu. Tinh dầu đi thẳng từ chai gốc vào ống chiết.',
    provenance: 'Giữ trọn hương đầu đến hương cuối',
  },
  {
    id: 'perk-batch',
    title: 'Nguồn Gốc Rõ Ràng',
    detail: 'Mỗi ống chiết 10ml đều ghi rõ số lô sản xuất (Batch Code) và ngày chiết trực tiếp trên tem chai.',
    provenance: 'Đối chiếu mã lô trực tiếp trên chai gốc',
  },
  {
    id: 'perk-uv-glass',
    title: 'Ống Thủy Tinh Dày Chống Sáng',
    detail: 'Vỏ chai chiết chuyên dụng phủ lớp cản tia cực tím, chống biến đổi tinh dầu khi mang theo hàng ngày.',
    provenance: 'Giúp bảo quản mùi hương ổn định lâu dài',
  },
  {
    id: 'perk-fullbox-rebate',
    title: 'Bảo Lưu 100% Giá Chiết Lên Full',
    detail: 'Nếu quyết định mua chai nguyên bản trong 30 ngày, chúng tôi khấu trừ 100% tiền chai chiết đã mua.',
    provenance: 'Đặc quyền trải nghiệm không rủi ro',
  },
];

/**
 * Ghi chú thẩm hương riêng cho từng tác phẩm nước hoa (thay thế hoàn toàn văn mẫu AI)
 */
export interface SommelierTastingProfile {
  match: string;
  note: string;
  badge: string;
  vibe: string;
  occasion: string;
}

export const SOMMELIER_TASTING_PROFILES: SommelierTastingProfile[] = [
  {
    match: 'aventus',
    note: 'Dứa tươi nướng rõ trong 20 phút đầu rồi chuyển dần sang gỗ bạch dương hun khói; rất bám trên sơ mi.',
    badge: 'Lịch Lãm & Quyền Lực',
    vibe: 'Dứa nướng hun khói & gỗ bạch dương vương giả',
    occasion: 'Công sở, gặp đối tác, ký kết hợp đồng',
  },
  {
    match: 'baccarat',
    note: 'Dễ gây "mù mũi tạm thời" sau 30 phút dù người xung quanh vẫn ngửi rõ; chỉ cần 2–3 nhát ở gáy và cổ áo.',
    badge: 'Sang Trọng & Lộng Lẫy',
    vibe: 'Nhụy hoa nghệ tây, hạnh nhân đắng & long diên hương',
    occasion: 'Tiệc tối sang trọng, dạ hội, thời tiết mát',
  },
  {
    match: 'santal 33',
    note: 'Giấy cói và bạch đậu khấu mở đầu khá khô sắc trên da dầu; nên thử ống 10ml trước khi quyết định Fullbox.',
    badge: 'Tinh Tế & Tối Giản',
    vibe: 'Gỗ đàn hương Úc mộc mạc, giấy cói & da thuộc',
    occasion: 'Cà phê, phòng trưng bày, phong cách tối giản',
  },
  {
    match: 'oud wood',
    note: 'Trầm hương được mài giũa êm mượt, không gắt mùi khói dầu — an toàn ngay cả trong phòng họp điều hòa.',
    badge: 'Đĩnh Đạc & Trầm Ấm',
    vibe: 'Gỗ trầm hương êm, gỗ hồng & tiêu Tứ Xuyên',
    occasion: 'Họp cấp cao, ký kết hợp đồng, dạ tiệc',
  },
  {
    match: 'naxos',
    note: 'Mật ong và lá thuốc lá ngọt dày ở 2 giờ đầu; tỏa đẹp nhất vào buổi tối hoặc thời tiết se lạnh.',
    badge: 'Phóng Khoáng & Ấm Áp',
    vibe: 'Mật ong vàng Sicilia, oải hương & lá thuốc lá ngọt',
    occasion: 'Cocktail bar, hẹn hò buổi tối, tiết trời thu đông',
  },
  {
    match: 'angels',
    note: 'Mở màn đậm vị rượu Cognac và quế ngọt ấm; nên tránh xịt quá tay vào trưa nắng nóng.',
    badge: 'Quyến Rũ & Say Đắm',
    vibe: 'Rượu Cognac ủ sồi, vỏ quế & vani praline',
    occasion: 'Hẹn hò lãng mạn, đêm mưa lạnh, lounge',
  },
  {
    match: 'delina',
    note: 'Hoa hồng Thổ Nhĩ Kỳ kết hợp vải thiều chua thanh; độ tỏa rất rộng nên chỉ cần 2 nhát ở cổ tay.',
    badge: 'Kiêu Kỳ & Nữ Tính',
    vibe: 'Hoa hồng Thổ Nhĩ Kỳ, quả vải & đại hoàng tươi',
    occasion: 'Tiệc cưới, hẹn hò, sự kiện ban ngày',
  },
  {
    match: 'layton',
    note: 'Táo xanh kết hợp thảo quả cay ấm tạo độ đối lập rõ nét; cực kỳ dễ nhận lời khen trong môi trường tiệc tối.',
    badge: 'Cuốn Hút & Hiện Đại',
    vibe: 'Táo xanh giòn, bạch đậu khấu & vani gỗ đàn hương',
    occasion: 'Tiệc tối, hẹn hò, dạo phố chiều mát',
  },
  {
    match: 'noir',
    note: 'Trà đen hun khói cùng quả sung mọng tạo chiều sâu tĩnh lặng, không đụng hàng số đông.',
    badge: 'Tĩnh Lặng & Khác Biệt',
    vibe: 'Trà đen, quả sung, gỗ tuyết tùng & cỏ hương bài',
    occasion: 'Không gian nghệ thuật, văn phòng sáng tạo',
  },
  {
    match: 'another 13',
    note: 'Hương xạ hương khoáng sạch tiệp hẳn vào mùi da riêng của từng người; càng cử động càng tỏa thanh tao.',
    badge: 'Sạch Sẽ & Cuốn Hút',
    vibe: 'Iso E Super, hạt vông vang, lê tươi & rêu sồi',
    occasion: 'Dùng hằng ngày, văn phòng, thời tiết nóng ẩm',
  },
  {
    match: 'gypsy',
    note: 'Chanh bách xù thanh mảnh quyện vani nhẹ; lưu hương trung bình 5–6 giờ nên rất hợp mang theo ống 10ml dặm lại.',
    badge: 'Tự Do & Nhẹ Nhàng',
    vibe: 'Quả bách xù, kim thông, chanh vàng & gỗ đàn hương',
    occasion: 'Đi làm hằng ngày, dã ngoại, mùa xuân hè',
  },
  {
    match: 'bleu',
    note: 'Cân bằng sạch sẽ giữa bưởi hồng và gỗ tuyết tùng; lựa chọn linh hoạt dùng được bốn mùa.',
    badge: 'Linh Hoạt Bốn Mùa',
    vibe: 'Bưởi hồng, bạc hà, gừng tươi & trầm hương nhẹ',
    occasion: 'Công sở, gặp khách hàng, sử dụng hằng ngày',
  },
];

export function resolveSommelierProfile(productName: string, primaryFamily: string): SommelierTastingProfile {
  const lower = (productName || '').toLowerCase();
  const matched = SOMMELIER_TASTING_PROFILES.find((p) => lower.includes(p.match));
  if (matched) return matched;

  const fam = (primaryFamily || 'Woody').toLowerCase();
  if (fam.includes('oriental') || fam.includes('gourmand') || fam.includes('amber')) {
    return {
      match: 'default-amber',
      note: 'Nốt hổ phách và nhựa thơm đậm độ ngọt ấm; tỏa đẹp nhất khi xịt nhẹ 2–3 nhát vào buổi tối.',
      badge: 'Ấm Áp & Sâu Lắng',
      vibe: 'Hổ phách trầm ấm, gia vị phương Đông & vani',
      occasion: 'Tiệc tối, hẹn hò, thời tiết mát mẻ',
    };
  }
  if (fam.includes('citrus') || fam.includes('aquatic') || fam.includes('floral') || fam.includes('fresh')) {
    return {
      match: 'default-fresh',
      note: 'Tầng hương đầu trong trẻo, dễ tiếp cận; mang theo ống chiết 10ml để làm mới sau 4–5 giờ.',
      badge: 'Thanh Khiết & Dễ Dùng',
      vibe: 'Cam chanh tươi sáng, hoa trắng & xạ hương sạch',
      occasion: 'Ban ngày, công sở, khí hậu nóng ẩm',
    };
  }
  return {
    match: 'default-woody',
    note: 'Cấu trúc gỗ khô mộc mạc, chuyển tầng chậm rãi trên da trong 2 giờ đầu; càng về cuối càng tròn vị.',
    badge: 'Trầm Ổn & Tinh Tế',
    vibe: 'Gỗ tuyết tùng, cỏ hương bài & nhựa thơm khô',
    occasion: 'Văn phòng, gặp gỡ đối tác, bốn mùa',
  };
}

/**
 * 4 Danh mục phong cách thưởng hương (fallback an toàn khi API chưa tải xong)
 */
export const HOME_CATEGORIES: CategorySpotlight[] = [
  {
    id: 'cat-nam',
    name: 'Khí Chất Nam Quyền Lực',
    subtitle: 'Gỗ Tuyết Tùng Hun Khói, Trầm Hương, Da Thuộc Cổ Điển',
    countCta: 'Khám phá ngay',
    image: '/images/hero-main-authentic.jpg',
    queryParam: { gender: 'Nam' },
  },
  {
    id: 'cat-nu',
    name: 'Kiêu Kỳ & Bí Ẩn Nữ',
    subtitle: 'Hoa Hồng Thổ Nhĩ Kỳ, Vani Rượu Bourbon, Hoa Diên Vĩ',
    countCta: 'Khám phá ngay',
    image: '/images/hero-decant-authentic.jpg',
    queryParam: { gender: 'Nữ' },
  },
  {
    id: 'cat-unisex',
    name: 'Hơi Thở Tự Do Unisex',
    subtitle: 'Cam Bergamot Calabria, Đàn Hương Úc, Xạ Hương Khoáng',
    countCta: 'Khám phá ngay',
    image: '/images/promo-trio-authentic.jpg',
    queryParam: { gender: 'Unisex' },
  },
  {
    id: 'cat-haute',
    name: 'Kiệt Tác Extrait Hiếm Có',
    subtitle: 'Nồng độ tinh dầu cao lưu hương vượt trội cả ngày dài',
    countCta: 'Khám phá ngay',
    image: '/images/hero-main-authentic.jpg',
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
    title: 'Chiết Kín Khí Giữ Mùi',
    desc: 'Không xịt phễu hở làm bay hơi cồn và đứt gãy nốt đầu. Tinh dầu đi thẳng từ chai gốc vào ống chiết.',
  },
  {
    icon: 'gavel',
    title: 'Bảo Lưu 100% Lên Fullbox',
    desc: 'Khấu trừ toàn bộ tiền chai chiết 10ml khi quý khách quyết định nâng cấp lên chai nguyên bản trong 30 ngày.',
  },
  {
    icon: 'view_column',
    title: 'Nguồn Gốc Rõ Ràng',
    desc: 'Mỗi ống chiết 10ml đều ghi rõ số lô sản xuất (Batch Code) và ngày chiết đối chiếu trực tiếp chai mẹ.',
  },
  {
    icon: 'published_with_changes',
    title: 'Thủy Tinh Kháng UV',
    desc: 'Giúp bảo quản mùi hương ổn định lâu dài chống oxy hóa và rò rỉ tinh dầu khi mang theo hàng ngày.',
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

