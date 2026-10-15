/**
 * @file home.model.ts
 * @description Định nghĩa các interface và dữ liệu tĩnh cho trang chủ (Home Feature)
 * theo chuẩn thiết kế Stitch Master & Haute Parfumerie.
 */

export interface HeroPerk {
  icon: string;
  title: string;
  desc: string;
}

export interface CategorySpotlight {
  id: string;
  name: string;
  tag: string;
  subtitle: string;
  countCta: string;
  image: string;
  queryParam: Record<string, string>;
}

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
  isFavorite?: boolean;
}

export interface BrandShowcaseItem {
  id: string;
  name: string;
  sub: string;
  count: string;
}

export interface ScienceBentoItem {
  icon: 'gavel' | 'sanitizer' | 'view_column' | 'published_with_changes';
  title: string;
  desc: string;
}

export interface CustomerTestimonial {
  author: string;
  role: string;
  productBadge: string;
  quote: string;
  avatar: string;
}

// ----------------------------------------------------------------------------
// DỮ LIỆU TĨNH CHUẨN TỪ BẢN THIẾT KẾ STITCH MASTER
// ----------------------------------------------------------------------------

export const HOME_HERO_PERKS: HeroPerk[] = [
  {
    icon: 'verified',
    title: '100% Chính Hãng Cam Kết',
    desc: 'Bồi thường 1000% nếu phát hiện giả, kèm tem niêm phong độc quyền.',
  },
  {
    icon: 'vaccines',
    title: 'Chiết Xi Lanh Áp Suất',
    desc: 'Quy chuẩn vô trùng khép kín, giữ trọn vẹn 3 tầng hương và chống oxy hóa.',
  },
  {
    icon: 'psychology',
    title: 'Tư Vấn Nốt Hương Sâu',
    desc: 'Chuyên gia mùi hương gợi ý theo cá tính, phong cách thời tiết và dịp sử dụng.',
  },
  {
    icon: 'bolt',
    title: 'Giao Hỏa Tốc 2H',
    desc: 'Nội thành TP. HCM & Hà Nội nhận ngay trong ngày, đóng gói chống sốc 3 lớp.',
  },
];

export const HOME_CATEGORIES: CategorySpotlight[] = [
  {
    id: 'cat-nam',
    name: 'Nước Hoa Nam',
    tag: 'Bản Lĩnh & Lịch Lãm',
    subtitle: 'Gỗ Tuyết Tùng, Hổ Phách, Trầm Hương, Da Thuộc',
    countCta: 'Khám phá 320+ sáng tạo',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDMR9HPrLOU_U6TnRH4Tg5DPTlsn7pAqPACbwCSmjp_FaEe85fFTZj0ymYGE-JH_jqdb9z9dqXi8A9d_VRjToyuZuKKgVsWHQ9sDRDfnbdrUXxjlZnyrShmNpeyli9psocC24siAEN3-HqziOLGAMIuvPvRt-zLkkbCNUA2pL-4JwqARy5tzsQEqqzLdWZJEFQKZCg6_b33D_sY4j4uG3PR2eMd6iyH4M_BYiSPzTNpJZs2OJrocj8j8w',
    queryParam: { gender: 'Nam' },
  },
  {
    id: 'cat-nu',
    name: 'Nước Hoa Nữ',
    tag: 'Quý Phái & Quyến Rũ',
    subtitle: 'Hoa Huệ Đỏ, Vani Bourbon, Hoa Nhài Grasse, Xạ Hương',
    countCta: 'Khám phá 410+ sáng tạo',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDpWPld4JaUKcT4hO7-mGy3LWUyHTLq_Vk0hyMvhSYxWNW0PCV4YHdWvkOzV_o3Ask_UkC0J7sHkyIPxZoImqL9Ezn-LTtuxn8C3LmVDGNq967XDO_AZUQx-wKk2LVzF7L2WlzfKe9j14Grjjy3y1cfsFLS0pxdEpCCsVLuNUefWykZPjnh79q-4-1YRastL90Lku0VBEE66Df3qP2mGoRRukPcWoSRLS8boEQJJ5XrGbbeGjAYOy3KkA',
    queryParam: { gender: 'Nữ' },
  },
  {
    id: 'cat-unisex',
    name: 'Nước Hoa Unisex',
    tag: 'Độc Bản & Phóng Khoáng',
    subtitle: 'Cam Bergamot, Gỗ Đàn Hương, Khoáng Biển, Xạ Trắng',
    countCta: 'Khám phá 280+ sáng tạo',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuC0_OFlIO-qLiFwKpzdnbMv7EqYVal9COYhlER8oIETois2BY4Fz7BwfkpfkvlVTmBxiQPk0VDnWH1AANGmQ7pKp3L6wIWl1jhngxCJtQLqXcRWjCMYBbghsH22XgyxedG2qCSE3Ph6Ctozr1syjmHoU4ei9brkWKxESenbFbs6ui5qriaId7iRx8Eupm54MmK4Bbt4eLVxxodGFESa8qqI5C1X7VVJfiUnl1Cpom3Q53zpgkEMmtI6Hg',
    queryParam: { gender: 'Unisex' },
  },
  {
    id: 'cat-haute',
    name: 'Haute Parfumerie',
    tag: 'Tuyệt Phẩm Giới Hạn',
    subtitle: 'Roja Dove, Clive Christian, Xerjoff, BDK, MFK',
    countCta: 'Khám phá 190+ kiệt tác',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuD9aGjpgrv43RDLM_fEP_HhELHYKzrELZfFUeSEFn28hYYuXzT-nm2L8OCRnIg1aaVI5RpR4iE7GXL3g0lsaz4CMRkBf3dUM6Uj6ovcxw1Dc1zTAd9D4X1sbA1uOBBZ_9zqIMoYCeMJF-XWkvyYPKF4oJsFrnXtKS_-Be63bOAxR8FjHKo2bXqBkOdsPxFysdqPbuVDKTzimxi0xrsKZ11P9M-jYTQmKdRkykgd40KYAR6Iy0i3qD_eNg',
    queryParam: { concentration: 'Extrait de Parfum' },
  },
];

export const HOME_BESTSELLERS: BestsellerProduct[] = [
  {
    id: 'mfk-baccarat-540-extrait',
    name: 'Baccarat Rouge 540 Extrait',
    brand: 'Maison Francis Kurkdjian',
    notes: 'Nghệ tây, Hạnh nhân đắng, Gỗ tuyết tùng, Long diên hương',
    rating: 5.0,
    reviewCount: 428,
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBOGkGx6PmQare_l-ChOMewWAOT8KMREBs1hB7xv868sq6v0R202dBomYuzM2RJgiqeIGjON4jA1kF7Z5S-wO50o155Gi6rtpkWy99gpGIDO5tLe-q9ybYvImUc0cBY4qKt3Hn16ZNpMD6r3hat_E9N4DNXquhoWBMCV34UsTiW1z29WY-p4kQWyT4kkDejPrtXU_PydJVeaqIFpJGDeC_gTkc0UZrfyPt_Mo_KUt6nenf3YElug_dmNQ',
    badges: ['Bestseller', 'Chính Hãng 100%'],
    scentFamily: 'amber',
    decantLabel: 'Chiết 10ml chuẩn',
    decantPrice: 890000,
    fullboxLabel: 'Fullbox 70ml',
    fullboxPrice: 9450000,
  },
  {
    id: 'creed-aventus-edp',
    name: 'Aventus Eau De Parfum',
    brand: 'The House of Creed',
    notes: 'Dứa hun khói, Gỗ bạch dương, Cam bergamot, Xạ hương',
    rating: 5.0,
    reviewCount: 612,
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuA2koD7iEyNnWsRsN0x_7UNlBltXmt3jGebAOUvco3a4RQr-RqOz_hQTE1KaBpxwZmw0i55I78B3sHN07kH68XY_YDxR3mHNkBXHtg6DRXX8U7Sd7-AhJux_viLrYKRHZZq8_YBEDUrrWmn14ObqdmnuYuyl8Rb3ONqolZRc7uiVIWl0Wd588B6Ho33zSGSL2HrloxbVR2BkWHs0vnzYkgA8EAcyXv0XYZ7gHHoBQQexigVBLbd9RmV9Q',
    badges: ['Vua Khen Ngợi', 'Batch Mới 2024'],
    scentFamily: 'woody',
    decantLabel: 'Chiết 10ml chuẩn',
    decantPrice: 690000,
    fullboxLabel: 'Fullbox 100ml',
    fullboxPrice: 8200000,
  },
  {
    id: 'le-labo-santal-33',
    name: 'Santal 33 Eau de Parfum',
    brand: 'Le Labo Parfums',
    notes: 'Gỗ đàn hương Úc, Bạch đậu khấu, Diên vĩ, Giấy cói',
    rating: 4.9,
    reviewCount: 530,
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBhnehprYQq00_RoiwoerPlEKHj8YuOUX-bJWg_j0BYX9c0NeURIAf8XW7BMxfEwh-E9qfRct-i9b_eBkKCOJPzp-uli9ZHqbA8JqTkEzsPuBtbOUZY0tQDwCsIJ0KURXTgN_LRjER8yzAh2fu7hlYjmiO4HqwUP-t9Zu4r_yjurRkqRwd7hzP4aQjd_CpwhLT8W_6wjmyISxisdQ6gxVcJfVurkA9tvX7J5xUxJojXNAAWhvqpMR5xng',
    badges: ['Iconic Niche', 'Chính Hãng 100%'],
    scentFamily: 'woody',
    decantLabel: 'Chiết 10ml chuẩn',
    decantPrice: 580000,
    fullboxLabel: 'Fullbox 100ml',
    fullboxPrice: 6850000,
  },
  {
    id: 'tom-ford-lost-cherry',
    name: 'Lost Cherry Eau de Parfum',
    brand: 'Tom Ford Private Blend',
    notes: 'Anh đào đen, Rượu mùi Griotte, Hạnh nhân, Đậu Tonka',
    rating: 4.9,
    reviewCount: 344,
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBQsM2c_9KUQk9I6pobVTpW5ewSNEZKJxkJUfvA2G2_J5Yk7urP8xB4WsrY82lRttzHI11u9hKUdt4xcnQrPbEQSOrof1Xb81CBw3JTbk5rcffJk4JLzsabgv5_rBK9rux_7Unl8UYww6xONstkQlh0QnrZOqyYgljkz2DR6cHs-wsyYANEsvlgplWrCV2Vnsz1d3RtRs1a0m3ynyrXPDg5QpuMvkL2ztw93WpgD2fUfIPiwH5bY7IE4g',
    badges: ['Gợi Cảm Tinh Tế', 'Chính Hãng 100%'],
    scentFamily: 'amber',
    decantLabel: 'Chiết 10ml chuẩn',
    decantPrice: 780000,
    fullboxLabel: 'Fullbox 50ml',
    fullboxPrice: 8450000,
  },
];

export const HOME_BRANDS: BrandShowcaseItem[] = [
  { id: 'creed', name: 'Creed', sub: 'Paris 1760', count: '42 Tuyệt Tác →' },
  { id: 'mfk', name: 'Maison Francis Kurkdjian', sub: 'Paris', count: '36 Tuyệt Tác →' },
  { id: 'lelabo', name: 'Le Labo', sub: 'Grasse - New York', count: '28 Tuyệt Tác →' },
  { id: 'tomford', name: 'Tom Ford', sub: 'Private Blend', count: '54 Tuyệt Tác →' },
  { id: 'byredo', name: 'Byredo', sub: 'Stockholm', count: '31 Tuyệt Tác →' },
  { id: 'kilian', name: 'Kilian Paris', sub: "L'œuvre Noire", count: '26 Tuyệt Tác →' },
  { id: 'diptyque', name: 'Diptyque', sub: '34 Boulevard Saint-Germain', count: '38 Tuyệt Tác →' },
  { id: 'pdm', name: 'Parfums de Marly', sub: 'Château de Marly', count: '29 Tuyệt Tác →' },
];

export const HOME_SCIENCE_PILLARS: ScienceBentoItem[] = [
  {
    icon: 'gavel',
    title: 'Cam Kết Chính Hãng 1000%',
    desc: 'Đền bù gấp 10 lần giá trị đơn hàng nếu phát hiện sản phẩm không chuẩn Authentic. Hóa đơn nhập khẩu, chứng từ lô hàng minh bạch.',
  },
  {
    icon: 'sanitizer',
    title: 'Xi Lanh Áp Suất Y Khoa',
    desc: 'Rút trực tiếp từ đáy chai gốc bằng đầu kim chuyên dụng không tiếp xúc không khí, bảo toàn cấu trúc phân tử tinh dầu tinh tế nhất.',
  },
  {
    icon: 'view_column',
    title: 'Đa Dạng Dung Tích',
    desc: 'Lựa chọn linh hoạt từ 2ml, 5ml, 10ml, 20ml bỏ túi cho tới Fullbox nguyên seal. Cho phép thử nghiệm trước khi quyết định đầu tư lớn.',
  },
  {
    icon: 'published_with_changes',
    title: 'Đổi Trả An Tâm Trong 48H',
    desc: 'Hỗ trợ đổi sang nốt hương khác nếu quý khách chưa hài lòng và tem niêm phong còn nguyên vẹn. Đội ngũ chuyên gia hỗ trợ tận tâm.',
  },
];

export const HOME_TESTIMONIALS: CustomerTestimonial[] = [
  {
    author: 'Minh Thảo',
    role: 'Giám đốc Sáng tạo, Hà Nội',
    productBadge: 'Đã mua Baccarat 540 Chiết',
    quote:
      'Mình từng sợ mua phải hàng pha tạp trôi nổi trên mạng. Nhưng khi nhận chai chiết 10ml từ Authentic với tem xi lanh niêm phong và vỏ nhôm vàng sang chảnh, xịt thử so với chai gốc ở sân bay Paris không khác một milimet nào. Rất tôn trọng khách hàng!',
    avatar:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBpKJKtMAIylFbAf2pYmX95E633k5Y7hah1gsngpw5s39MOCVBpsLppZMTPkUVgMYxm-jApQoHdj5trBfAPo-Mf2X8x4MpgQV9lwUVMQujaw3VN_sMJm33TrIhutF4j8oOHBfg-GbkHqm01Afxdg_2KDqzXcPBgUMVXTFIcwwZYfIwbGXLXlJGrcbuWKdf_DYJgtPm2aGHuf371VtUudRm6wZPT2jL1P9tunPmz7Q6vQbbpkaKAGkKG0A',
  },
  {
    author: 'Quốc Bảo',
    role: 'Kiến Trúc Sư, TP. Hồ Chí Minh',
    productBadge: 'Đã mua Santal 33 Full 100ml',
    quote:
      'Dịch vụ tư vấn nốt hương của Authentic phải nói là chuẩn chuyên môn. Bạn chuyên viên hỏi rất kỹ về môi trường làm việc máy lạnh và phong cách ăn mặc trước khi chốt đơn. Giao hàng hỏa tốc trong 1 tiếng rưỡi tại Quận 1, hộp bọc lụa cực kỳ trang trọng.',
    avatar:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuA7DHajHHWNErmvXEE0V2UEBc5Z91fu_fjCir7_hnjgQHCpQu-nmA6xGlwKwWCbZe2G71AZLr5M4-_o_QktvhpK8YwGg_5ed9hWSD_alziJki3tchzEMHsSti-oSZWi05TuwW_UDqoN6Aq7t9J9hwytX4xmhzRx1wHTDwrg8HpzTg-PLaOahISpAeedPQZvHgDUljOLHi4hVAUDllQ_6B3Na42oANDXXd_7POu5F_fxT892ttnr_xinHQ',
  },
  {
    author: 'Hoàng Yến',
    role: 'Content Creator & Fragrance Reviewer',
    productBadge: 'Đã mua Roja Elysium Chiết',
    quote:
      'Với người sưu tập nước hoa Niche như mình, việc có được đơn vị chiết chuẩn áp suất như Authentic giúp tiết kiệm hàng chục triệu để test mùi trước khi mua full size. Rất hài lòng về độ uy tín và phong thái phục vụ hoàng gia.',
    avatar:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAJEXMnE8lUDaAI06O1QuieDqLQJmBpVeOEsB7YrlN-OItASpEEnnUqafezrvGIMNb7L474Qw0_aZTafQIT17BKY441wpYZSNNw-u2YSBYK3kiLQUdUwP-4L23loUWJirMbzN7HK2j6yb-R92kup4eI5YMOBclXx8zWxGPXb9Hf_pZQZSn9wKxWy6wRuBfuKrxonZzENwZfwMEL24LbI551i8B4NuluuUk9LGnnw54GpmhHBoXqDvabTw',
  },
];
