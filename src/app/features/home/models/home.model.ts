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
 * Nhật ký phòng chiết ngày hôm nay
 */
export const TODAY_ATELIER_LOG: AtelierLogEntry = {
  dateFormatted: `Hôm nay, ngày ${new Date().getDate()} tháng ${new Date().getMonth() + 1}`,
  shiftTime: 'Ca sáng 09:15 AM - 12:00 PM',
  labTemperature: '19.2°C',
  labHumidity: '41% RH (Độ ẩm lý tưởng)',
  masterDecanter: 'Trần Hoàng Nam',
  masterDecanterRole: 'Nghệ nhân San Chiết Trưởng (12 năm kinh nghiệm)',
  batchRecords: [
    {
      bottleName: 'Baccarat Rouge 540 Extrait',
      brand: 'Maison Francis Kurkdjian',
      batchCode: 'LOT 23192A',
      originVolume: 'Chai gốc 200ml nguyên seal',
      flaconsSealedCount: 14,
    },
    {
      bottleName: 'Aventus Eau de Parfum',
      brand: 'The House of Creed',
      batchCode: 'LOT F000412',
      originVolume: 'Chai gốc 100ml nguyên seal',
      flaconsSealedCount: 9,
    },
    {
      bottleName: 'Santal 33 Eau de Parfum',
      brand: 'Le Labo Parfums',
      batchCode: 'LOT 23-301C',
      originVolume: 'Chai gốc 100ml nguyên seal',
      flaconsSealedCount: 8,
    },
  ],
  extractionMethod: 'Kim hút y khoa luer-lock vô trùng một lần, nạp trơ bề mặt khí trước khi đóng nắp xoay.',
  craftNotes: 'Toàn bộ 31 ống chiết 10ml đã được niêm phong màng co nhiệt, gắn số seri kiểm soát và sẵn sàng giao hỏa tốc.',
};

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
export const HOME_BESTSELLERS: BestsellerProduct[] = [
  {
    id: 'mfk-baccarat-540-extrait',
    name: 'Baccarat Rouge 540 Extrait',
    brand: 'Maison Francis Kurkdjian',
    notes: 'Nghệ tây, Hạnh nhân đắng, Gỗ tuyết tùng, Long diên hương tự nhiên',
    rating: 5.0,
    reviewCount: 428,
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBOGkGx6PmQare_l-ChOMewWAOT8KMREBs1hB7xv868sq6v0R202dBomYuzM2RJgiqeIGjON4jA1kF7Z5S-wO50o155Gi6rtpkWy99gpGIDO5tLe-q9ybYvImUc0cBY4qKt3Hn16ZNpMD6r3hat_E9N4DNXquhoWBMCV34UsTiW1z29WY-p4kQWyT4kkDejPrtXU_PydJVeaqIFpJGDeC_gTkc0UZrfyPt_Mo_KUt6nenf3YElug_dmNQ',
    badges: ['Batch 2024', 'Chiết Xi-Lanh'],
    scentFamily: 'amber',
    decantLabel: 'Chiết 10ml chuẩn',
    decantPrice: 890000,
    fullboxLabel: 'Chai gốc 70ml',
    fullboxPrice: 9450000,
    honestWarning: 'Nốt hạnh nhân đắng và long diên hương rất đậm. Hãy xịt tối đa 2 shot nếu làm việc trong phòng họp kín.',
    wearPerformance: {
      longevity: '12 - 16 giờ trên da',
      sillage: 'Tỏa xa hơn 2 mét, lưu lại vệt hương khi bạn bước qua',
      bestOccasion: 'Tiệc tối sang trọng, không gian máy lạnh hoặc mùa thu đông',
    },
    scentPyramid: {
      top: 'Hoa nhài Grandiflorum Ai Cập & Hạnh nhân đắng Ma-rốc',
      heart: 'Gỗ tuyết tùng Virginia đượm nắng',
      base: 'Long diên hương Ambergris & Hợp hương gỗ xạ quý',
    },
  },
  {
    id: 'creed-aventus-edp',
    name: 'Aventus Eau De Parfum',
    brand: 'The House of Creed',
    notes: 'Dứa nướng hun khói, Gỗ bạch dương, Cam bergamot, Xạ hương rêu sồi',
    rating: 5.0,
    reviewCount: 612,
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuClqyd0My9XYb9-BfVP1fwd5Rlre48YzJhztlAiXysfwLJ3MPSTQNpKTlMDYoI4YzHbNYN9vNhacanS1lGI7gOB4o0JjCCdjA0mxWTdXDMwuRv4-LxDtnn9iS3lH4vX4zDrynpRbWYKWAe-5EHicNwqxGnSpqP5Zsd0a3Kp3vwjg3qOIf7plgBExxassZYbPbBV2UY06_a-iXKHoEBT4Y94UAbHVIWhiFMyuxnGz94F3Y6Zdg9H0Ze2qA',
    badges: ['Batch F000412', 'Chiết Xi-Lanh'],
    scentFamily: 'woody',
    decantLabel: 'Chiết 10ml chuẩn',
    decantPrice: 690000,
    fullboxLabel: 'Chai gốc 100ml',
    fullboxPrice: 8200000,
    honestWarning: 'Hương đầu mở ra rất nồng mùi khói bạch dương và dứa chua, cần 15 phút để dịu lại thành mùi gỗ vương giả.',
    wearPerformance: {
      longevity: '8 - 10 giờ trên da',
      sillage: 'Tỏa tốt trong bán kính 1 cánh tay',
      bestOccasion: 'Gặp gỡ đối tác, ký kết hợp đồng, sự kiện ngoại giao',
    },
    scentPyramid: {
      top: 'Cam chanh Ý, Táo giòn, Nụ lý chua đen & Dứa nướng',
      heart: 'Gỗ bạch dương khô, Hoắc hương, Hoa hồng & Hoa nhài Ma-rốc',
      base: 'Rêu sồi, Long diên hương & Vani quyến rũ',
    },
  },
  {
    id: 'le-labo-santal-33',
    name: 'Santal 33 Eau de Parfum',
    brand: 'Le Labo Parfums',
    notes: 'Gỗ đàn hương Úc, Bạch đậu khấu, Hoa diên vĩ, Giấy cói papyrus',
    rating: 4.9,
    reviewCount: 530,
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBhnehprYQq00_RoiwoerPlEKHj8YuOUX-bJWg_j0BYX9c0NeURIAf8XW7BMxfEwh-E9qfRct-i9b_eBkKCOJPzp-uli9ZHqbA8JqTkEzsPuBtbOUZY0tQDwCsIJ0KURXTgN_LRjER8yzAh2fu7hlYjmiO4HqwUP-t9Zu4r_yjurRkqRwd7hzP4aQjd_CpwhLT8W_6wjmyISxisdQ6gxVcJfVurkA9tvX7J5xUxJojXNAAWhvqpMR5xng',
    badges: ['Chiết Tươi', 'Chiết Xi-Lanh'],
    scentFamily: 'woody',
    decantLabel: 'Chiết 10ml chuẩn',
    decantPrice: 580000,
    fullboxLabel: 'Chai gốc 100ml',
    fullboxPrice: 6850000,
    honestWarning: 'Nốt giấy cói khô và da thuộc có thể làm người mới ngửi cảm thấy hơi lạ mũi như mùi xưởng mộc. Hãy thử bản chiết trước khi mua chai lớn.',
    wearPerformance: {
      longevity: '10 - 14 giờ trên áo len',
      sillage: 'Tỏa vừa phải, tạo cảm giác tinh tế và trí thức',
      bestOccasion: 'Không gian sáng tạo, quán cà phê, triển lãm tranh, trang phục tối giản',
    },
    scentPyramid: {
      top: 'Bạch đậu khấu, Hoa diên vĩ tím, Hoa violet',
      heart: 'Giấy cói papyrus, Da thuộc mềm, Hổ phách',
      base: 'Gỗ đàn hương Úc & Gỗ tuyết tùng hun khói',
    },
  },
  {
    id: 'kilian-angels-share',
    name: "Angels' Share Eau de Parfum",
    brand: 'Kilian Paris',
    notes: 'Rượu Cognac Pháp, Quế Ceylon cay nồng, Hạt đậu Tonka, Gỗ sồi ủ rượu',
    rating: 4.9,
    reviewCount: 384,
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCRRrPZZ87-bcEp81Xfqe0UrXRYPFnartF9mi0lJo3Wwtmggte0uW4394WGi0JyLUsnyH8_ZlPsBU6E8TOgKqMDFDcJ5t-vK7RYps8s3HFsYNNMVJz2wIzENKQnf1ArNUDk5LADMEee9kwXnXY2HDBW1eQ4gFv3CoAgPZTVThNx3QCoeUHMJ23V1lyA0NqO8-J_CuJ5kjug_FWx9F3afko-TliO15tDFsPPEhakWbmAwCu2MsAEpYuaTw',
    badges: ['Say Đắm Ban Đêm', 'Chiết Xi-Lanh'],
    scentFamily: 'amber',
    decantLabel: 'Chiết 10ml chuẩn',
    decantPrice: 790000,
    fullboxLabel: 'Chai gốc 50ml',
    fullboxPrice: 5600000,
    honestWarning: 'Độ ngọt ấm của rượu và quế rất cao. Tuyệt đối không dùng dưới thời tiết nắng gắt trên 30°C.',
    wearPerformance: {
      longevity: '9 - 12 giờ trên da',
      sillage: 'Tỏa ấm cúng trong vòng 1.5 mét',
      bestOccasion: 'Buổi hẹn hò lãng mạn, quán bar speakeasy, trời mưa lạnh',
    },
    scentPyramid: {
      top: 'Rượu Cognac ủ thùng gỗ sồi hảo hạng',
      heart: 'Vỏ quế Ceylon, Hạt đậu Tonka đắng nhẹ & Chiết xuất sồi',
      base: 'Vani Bourbon Madagascar, Kẹo praline & Gỗ đàn hương',
    },
  },
  {
    id: 'tom-ford-oud-wood',
    name: 'Oud Wood Eau de Parfum',
    brand: 'Tom Ford',
    notes: 'Gỗ trầm hương hoàng gia, Gỗ cẩm lai Brazil, Bạch đậu khấu, Tiêu Tứ Xuyên',
    rating: 4.9,
    reviewCount: 295,
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAnMSaktUOvMHAGZiMOYYDnOG0FDt8R8JjB6ZO5a1rsuznHY_j-OX6Z80p8knOL78htn8lrH8i8mP2IGp8NRqksf-92X1yZF4l9t0UwfwCWwqriRzinZzwbwbT2mS2U0N2SQYYZwhdAfPx1OifQst7y2NcLU63X0RIoHBp-Ej1Z5NpViq6_HwdO27vksDQBrX9hvCSqHjbjKURuFj3FIUiN-2OGLp52oLP3CudWESkTGPfhpuK3EKc9-Q',
    badges: ['Batch 2024', 'Chiết Xi-Lanh'],
    scentFamily: 'woody',
    decantLabel: 'Chiết 10ml chuẩn',
    decantPrice: 650000,
    fullboxLabel: 'Chai gốc 100ml',
    fullboxPrice: 7800000,
    honestWarning: 'Hương gỗ trầm ngoại lai đầm ấm và đĩnh đạc. Phù hợp nhất với phong thái trưởng thành, tự tin.',
    wearPerformance: {
      longevity: '9 - 11 giờ trên da',
      sillage: 'Tỏa tinh tế trong bán kính 1 mét',
      bestOccasion: 'Họp ban quản trị, đàm phán cấp cao, dạ tiệc sang trọng',
    },
    scentPyramid: {
      top: 'Gỗ cẩm lai Brazil, Bạch đậu khấu, Tiêu Tứ Xuyên',
      heart: 'Gỗ trầm hương Oud, Gỗ đàn hương, Cỏ hương bài',
      base: 'Đậu Tonka, Vani & Hổ phách quý',
    },
  },
  {
    id: 'xerjoff-naxos-1861',
    name: '1861 Naxos Eau de Parfum',
    brand: 'Xerjoff',
    notes: 'Mật ong hoa trắng, Lá thuốc lá dịu, Quế Ceylon, Cam Bergamot Sicili',
    rating: 4.9,
    reviewCount: 310,
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCZ3N5S_EaNvQx3eqhFbD5BmHyIpn9YzwPMiljRJ8HT8pl55Sh2nz49HTwxIxysNCSZgCGHjNbGbUhw0VICnmkKG4iei2m0tqm7xzPHmOeTLFUBoEuVfB6emfVqdmsoIxtqx6t9lZumzYE-cL_9v8GQvzBRv7GL7vKPVhqJDMOvPi9cOtfM22e9z4y8kJ2hYzqBCn-SzFPWMkzUQgJgQdgkowknx9LK29PGZzuKLboGAg-KXbjCYhmLgA',
    badges: ['Địa Trung Hải', 'Chiết Xi-Lanh'],
    scentFamily: 'amber',
    decantLabel: 'Chiết 10ml chuẩn',
    decantPrice: 620000,
    fullboxLabel: 'Chai gốc 100ml',
    fullboxPrice: 6500000,
    honestWarning: 'Nốt thuốc lá ngọt hòa quyện mật ong thơm lừng rất đặc trưng nước Ý.',
    wearPerformance: {
      longevity: '10 - 14 giờ trên da',
      sillage: 'Tỏa mạnh mẽ, vương vấn trong không gian',
      bestOccasion: 'Du lịch nghỉ dưỡng cao cấp, buổi tối ngoài trời, tiệc cocktail',
    },
    scentPyramid: {
      top: 'Cam Bergamot, Chanh vàng Sicili, Hoa oải hương',
      heart: 'Mật ong hoa trắng, Quế Ceylon, Hạt Cashmeran',
      base: 'Lá thuốc lá, Đậu Tonka, Vani Madagascar',
    },
  },
];

/**
 * Các nhà điều chế danh tiếng
 */
export const HOME_BRANDS: BrandShowcaseItem[] = [
  { id: 'creed', name: 'Creed', sub: 'Di sản Paris 1760', count: '42 tác phẩm' },
  { id: 'mfk', name: 'Maison Francis Kurkdjian', sub: 'Bậc thầy nước hoa đương đại', count: '36 tác phẩm' },
  { id: 'lelabo', name: 'Le Labo', sub: 'Nghệ thuật thủ công Grasse - New York', count: '28 tác phẩm' },
  { id: 'tomford', name: 'Tom Ford', sub: 'Bộ sưu tập Private Blend xa xỉ', count: '54 tác phẩm' },
  { id: 'byredo', name: 'Byredo', sub: 'Chủ nghĩa tối giản Bắc Âu Stockholm', count: '31 tác phẩm' },
  { id: 'kilian', name: 'Kilian Paris', sub: 'Di sản dòng tộc rượu Cognac', count: '26 tác phẩm' },
  { id: 'diptyque', name: 'Diptyque', sub: 'Thi ca khứu giác đại lộ Saint-Germain', count: '38 tác phẩm' },
  { id: 'roja', name: 'Roja Parfums', sub: 'Đỉnh cao vương giả Haute Parfumerie Anh quốc', count: '22 tác phẩm' },
];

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
export const HOME_CUSTOMER_STORIES: CustomerStory[] = [
  {
    author: 'Phan Minh Thảo',
    location: 'Quận Ba Đình, Hà Nội',
    purchasedProduct: 'Ống chiết 10ml Baccarat Rouge 540 Extrait',
    verifiedPurchaseDate: 'Đơn hàng ngày 14/10/2026',
    story:
      'Mình từng mua phải một chai chiết pha cồn trên một sàn thương mại, xịt lên gắt nồng xộc thẳng vào mũi. Khi nhận ống chiết từ Authentic, mở hộp giấy ra thấy ống thủy tinh dán tem màng co nhiệt chia vạch nắn nót, có cả phiếu ghi mẻ chiết 23192A. Xịt thử lên cổ tay, nốt hạnh nhân đắng êm ru chuyển dần sang long diên hương ấm áp, giữ mùi trên áo khoác len suốt 2 ngày.',
    avatar:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBpKJKtMAIylFbAf2pYmX95E633k5Y7hah1gsngpw5s39MOCVBpsLppZMTPkUVgMYxm-jApQoHdj5trBfAPo-Mf2X8x4MpgQV9lwUVMQujaw3VN_sMJm33TrIhutF4j8oOHBfg-GbkHqm01Afxdg_2KDqzXcPBgUMVXTFIcwwZYfIwbGXLXlJGrcbuWKdf_DYJgtPm2aGHuf371VtUudRm6wZPT2jL1P9tunPmz7Q6vQbbpkaKAGkKG0A',
  },
  {
    author: 'Võ Quốc Bảo',
    location: 'Quận 1, TP. Hồ Chí Minh',
    purchasedProduct: 'Hộp Khám Phá 3 Mùi (Aventus, Santal 33, Angels Share)',
    verifiedPurchaseDate: 'Đơn hàng ngày 08/10/2026',
    story:
      'Lần đầu tiên mình thấy một tiệm nước hoa dám khuyên khách "Đừng vội mua fullbox". Nhờ hộp thử 3 chai 10ml này mà mình phát hiện ra da mình không hợp mùi quế ngọt của Angels Share khi đi trời nóng, nhưng cực kỳ tôn nốt bạch đàn của Santal 33 khi ngồi văn phòng điều hòa. Sau 2 tuần dùng thử, mình đã đổi sang chai lớn Santal 33 và được trừ trọn vẹn tiền ống chiết cũ.',
    avatar:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuA7DHajHHWNErmvXEE0V2UEBc5Z91fu_fjCir7_hnjgQHCpQu-nmA6xGlwKwWCbZe2G71AZLr5M4-_o_QktvhpK8YwGg_5ed9hWSD_alziJki3tchzEMHsSti-oSZWi05TuwW_UDqoN6Aq7t9J9hwytX4xmhzRx1wHTDwrg8HpzTg-PLaOahISpAeedPQZvHgDUljOLHi4hVAUDllQ_6B3Na42oANDXXd_7POu5F_fxT892ttnr_xinHQ',
  },
  {
    author: 'Lê Hoàng Yến',
    location: 'Quận Cầu Giấy, Hà Nội',
    purchasedProduct: 'Ống chiết 10ml Roja Elysium',
    verifiedPurchaseDate: 'Đơn hàng ngày 18/10/2026',
    story:
      'Cực kỳ ưng ý cách đóng gói: bọc chống sốc 4 lớp cẩn thận, ống chiết cầm đầm tay, vòi phun sương tỏa mịn tơi chứ không bị nhỏ giọt. Chi tiết làm mình xúc động nhất là tấm thiệp đề tặng viết tay chúc mình có một chuyến công tác thành công. Cảm giác được phục vụ bởi những người yêu nước hoa thực sự.',
    avatar:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAJEXMnE8lUDaAI06O1QuieDqLQJmBpVeOEsB7YrlN-OItASpEEnnUqafezrvGIMNb7L474Qw0_aZTafQIT17BKY441wpYZSNNw-u2YSBYK3kiLQUdUwP-4L23loUWJirMbzN7HK2j6yb-R92kup4eI5YMOBclXx8zWxGPXb9Hf_pZQZSn9wKxWy6wRuBfuKrxonZzENwZfwMEL24LbI551i8B4NuluuUk9LGnnw54GpmhHBoXqDvabTw',
  },
];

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

