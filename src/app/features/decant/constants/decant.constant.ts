/**
 * @file decant.constant.ts
 * @description UI Constants & Master data cho phân hệ Decant Privé Atelier
 */

import {
  DiscoveryCoffretSet,
  RefillProduct,
  SkinTesterOption,
  FragranceFamilySample,
  DecantReview,
} from '../models/decant.model';

export const COFFRET_SETS: DiscoveryCoffretSet[] = [
  {
    id: 'SET-LE-QUOTIDIEN',
    name: 'Set “Le Quotidien”',
    subtitle: 'Thanh Lịch & Tươi Sáng Ban Ngày',
    tag: '3x 5ml Coffret',
    occasion: 'Công Sở & Hội Họp',
    tubesCount: 3,
    tubeVolumeMl: 5,
    price: 890000,
    image:
      'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?q=80&w=800&auto=format&fit=crop',
    items: [
      { brand: 'Creed', name: 'Aventus Eau De Parfum', productId: 'PROD-CREED-AVENTUS' },
      { brand: 'Roja Parfums', name: 'Elysium Parfum Cologne', productId: 'PROD-ROJA-ELYSIUM' },
      { brand: 'Creed', name: 'Silver Mountain Water', productId: 'PROD-CREED-SMW' },
    ],
    description:
      'Tuyển tập 3 nốt hương ban ngày tinh tế, thanh thoát, khởi tạo phong thái đĩnh đạc và tươi mới trọn vẹn 8 tiếng công sở.',
  },
  {
    id: 'SET-NUIT-MYSTERIEUSE',
    name: 'Set “Nuit Mystérieuse”',
    subtitle: 'Hút Hồn & Say Mê Ban Đêm',
    tag: '3x 5ml Coffret',
    occasion: 'Dạ Tiệc & Quyến Rũ',
    tubesCount: 3,
    tubeVolumeMl: 5,
    price: 1150000,
    image:
      'https://images.unsplash.com/photo-1547887537-6158d64c35b3?q=80&w=800&auto=format&fit=crop',
    items: [
      { brand: 'MFK', name: 'Baccarat Rouge 540 Extrait', productId: 'PROD-MFK-BR540-EXT' },
      { brand: 'Kilian', name: "Angels' Share EDP", productId: 'PROD-KILIAN-ANGELS-SHARE' },
      { brand: 'MFK', name: 'Grand Soir Eau De Parfum', productId: 'PROD-MFK-GRAND-SOIR' },
    ],
    description:
      'Bản hòa tấu lộng lẫy của hổ phách, rượu cognac cay nồng và vani xa hoa, ngự trị trong những buổi dạ tiệc sang trọng.',
  },
  {
    id: 'SET-SANTAL-CUIR',
    name: 'Set “Santal & Cuir”',
    subtitle: 'Khói Gỗ, Da Thuộc & Khí Chất',
    tag: '3x 5ml Coffret',
    occasion: 'Trầm Ấm & Cá Tính',
    tubesCount: 3,
    tubeVolumeMl: 5,
    price: 920000,
    image:
      'https://images.unsplash.com/photo-1523293182086-7651a899d37f?q=80&w=800&auto=format&fit=crop',
    items: [
      { brand: 'Le Labo', name: 'Santal 33 Eau De Parfum', productId: 'PROD-LELABO-S33' },
      { brand: 'Tom Ford', name: 'Ombré Leather EDP', productId: 'PROD-TF-OMBRE-LEATHER' },
      { brand: 'Maison Margiela', name: 'Jazz Club', productId: 'PROD-MM-JAZZ-CLUB' },
    ],
    description:
      'Hòa trộn giữa khói gỗ bạch dương, da thuộc bụi bặm và thuốc lá ngâm rượu rum, tôn vinh cá tính độc lập, mạnh mẽ.',
  },
];

export const REFILL_PRODUCTS: RefillProduct[] = [
  {
    id: 'REFILL-BR540-EXT',
    productId: 'PROD-MFK-BR540-EXT',
    brand: 'Maison Francis Kurkdjian',
    name: 'Baccarat 540 Extrait (Refill)',
    notesSummary: 'Hạnh nhân đắng, Nghệ tây, Gỗ tuyết tùng',
    badgeTag: 'Signature Refill',
    batchTag: 'Nồng độ Extrait',
    image:
      'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?q=80&w=800&auto=format&fit=crop',
    variants: {
      '10ml': { price: 890000, volumeMl: 10, label: '10ml · 890.000₫' },
      '20ml': { price: 1690000, volumeMl: 20, label: '20ml · 1.690.000₫' },
    },
  },
  {
    id: 'REFILL-CREED-AVENTUS',
    productId: 'PROD-CREED-AVENTUS',
    brand: 'The House of Creed',
    name: 'Aventus Eau De Parfum (Refill)',
    notesSummary: 'Dứa hun khói, Gỗ bạch dương, Long diên hương',
    badgeTag: 'Signature Refill',
    batchTag: 'Batch F 2024',
    image:
      'https://images.unsplash.com/photo-1523293182086-7651a899d37f?q=80&w=800&auto=format&fit=crop',
    variants: {
      '10ml': { price: 690000, volumeMl: 10, label: '10ml · 690.000₫' },
      '20ml': { price: 1320000, volumeMl: 20, label: '20ml · 1.320.000₫' },
    },
  },
  {
    id: 'REFILL-LELABO-S33',
    productId: 'PROD-LELABO-S33',
    brand: 'Le Labo Parfums',
    name: 'Santal 33 EDP (Refill)',
    notesSummary: 'Gỗ đàn hương Úc, Bạch đậu khấu, Da thuộc',
    badgeTag: 'Signature Refill',
    batchTag: 'Chiết Tươi Từng Ngày',
    image:
      'https://images.unsplash.com/photo-1547887537-6158d64c35b3?q=80&w=800&auto=format&fit=crop',
    variants: {
      '10ml': { price: 580000, volumeMl: 10, label: '10ml · 580.000₫' },
      '20ml': { price: 1100000, volumeMl: 20, label: '20ml · 1.100.000₫' },
    },
  },
  {
    id: 'REFILL-ANGELS-SHARE',
    productId: 'PROD-KILIAN-ANGELS-SHARE',
    brand: 'Kilian Paris',
    name: "Angels' Share EDP (Refill)",
    notesSummary: 'Rượu Cognac hảo hạng, Quế Sri Lanka, Đậu Tonka',
    badgeTag: 'Signature Refill',
    batchTag: 'Gourmand Boozy',
    image:
      'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?q=80&w=800&auto=format&fit=crop',
    variants: {
      '10ml': { price: 650000, volumeMl: 10, label: '10ml · 650.000₫' },
      '20ml': { price: 1250000, volumeMl: 20, label: '20ml · 1.250.000₫' },
    },
  },
];

export const SKIN_TESTER_OPTIONS: SkinTesterOption[] = [
  {
    id: 'TESTER-VIAL-2ML',
    name: 'Vial Thử Nghiệm 2ml Trên Da',
    sizeLabel: 'Vial Thử 2ml (~35 lần xịt)',
    sprayCountText: '~35 lần xịt',
    durationText: '5 - 7 ngày thẩm hương',
    startingPrice: 160000,
    description:
      'Đủ thử nghiệm trong 5-7 ngày liên tục trên cổ tay và trang phục để cảm nhận độ bám tỏa thực tế theo cơ địa riêng.',
    image:
      'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?q=80&w=800&auto=format&fit=crop',
  },
  {
    id: 'TESTER-TUBE-5ML',
    name: 'Ống Bỏ Túi 5ml Trải Nghiệm',
    sizeLabel: 'Ống 5ml Vòi Vàng (~80 lần xịt)',
    sprayCountText: '~80 lần xịt',
    durationText: '14 ngày làm quen',
    startingPrice: 320000,
    description:
      'Lựa chọn tối ưu cho 14 ngày làm quen mùi hương trước khi kích hoạt chính sách nâng cấp Fullbox hoàn tiền 100%.',
    image:
      'https://images.unsplash.com/photo-1547887537-6158d64c35b3?q=80&w=800&auto=format&fit=crop',
  },
];

export const FRAGRANCE_FAMILY_SAMPLES: FragranceFamilySample[] = [
  {
    id: 'SMP-ROJA-ELYSIUM',
    productId: 'PROD-ROJA-ELYSIUM',
    name: 'Elysium Parfum Cologne',
    brand: 'Roja Parfums',
    family: 'citrus',
    familyNameVi: 'Citrus Sảng Khoái',
    vialPrice: 180000,
    tube5mlPrice: 380000,
    image:
      'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?q=80&w=800&auto=format&fit=crop',
    keyNotes: 'Bưởi chùm, Chanh vàng, Cỏ hương bài, Xạ hương',
  },
  {
    id: 'SMP-CREED-SMW',
    productId: 'PROD-CREED-SMW',
    name: 'Silver Mountain Water',
    brand: 'Creed',
    family: 'citrus',
    familyNameVi: 'Citrus Sảng Khoái',
    vialPrice: 170000,
    tube5mlPrice: 350000,
    image:
      'https://images.unsplash.com/photo-1523293182086-7651a899d37f?q=80&w=800&auto=format&fit=crop',
    keyNotes: 'Trà xanh tuyết sơn, Cam bergamot, Nho đen Hy Lạp',
  },
  {
    id: 'SMP-MFK-BR540-FLORAL',
    productId: 'PROD-MFK-BR540-EXT',
    name: 'Baccarat Rouge 540 Extrait',
    brand: 'Maison Francis Kurkdjian',
    family: 'floral',
    familyNameVi: 'Floral Nữ Tính & Kiêu Kỳ',
    vialPrice: 220000,
    tube5mlPrice: 480000,
    image:
      'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?q=80&w=800&auto=format&fit=crop',
    keyNotes: 'Nghệ tây vàng, Hoa nhài Ai Cập, Hổ phách trắng',
  },
  {
    id: 'SMP-LELABO-S33',
    productId: 'PROD-LELABO-S33',
    name: 'Santal 33 Eau De Parfum',
    brand: 'Le Labo Parfums',
    family: 'woody',
    familyNameVi: 'Woody Gỗ Trầm & Thảo Mộc',
    vialPrice: 160000,
    tube5mlPrice: 320000,
    image:
      'https://images.unsplash.com/photo-1547887537-6158d64c35b3?q=80&w=800&auto=format&fit=crop',
    keyNotes: 'Gỗ đàn hương Úc, Giấy cói, Tuyết tùng, Da thuộc',
  },
  {
    id: 'SMP-TF-OMBRE',
    productId: 'PROD-TF-OMBRE-LEATHER',
    name: 'Ombré Leather EDP',
    brand: 'Tom Ford',
    family: 'woody',
    familyNameVi: 'Woody Gỗ Trầm & Thảo Mộc',
    vialPrice: 170000,
    tube5mlPrice: 340000,
    image:
      'https://images.unsplash.com/photo-1523293182086-7651a899d37f?q=80&w=800&auto=format&fit=crop',
    keyNotes: 'Da thuộc Tuscany, Bạch đậu khấu, Hoa nhài Ả Rập',
  },
  {
    id: 'SMP-KILIAN-ANGELS',
    productId: 'PROD-KILIAN-ANGELS-SHARE',
    name: "Angels' Share EDP",
    brand: 'Kilian Paris',
    family: 'amber',
    familyNameVi: 'Amber & Gourmand Quyến Rũ',
    vialPrice: 190000,
    tube5mlPrice: 390000,
    image:
      'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?q=80&w=800&auto=format&fit=crop',
    keyNotes: 'Rượu Cognac, Quế Sri Lanka, Kẹo Praline, Gỗ sồi Pháp',
  },
  {
    id: 'SMP-MFK-GRAND-SOIR',
    productId: 'PROD-MFK-GRAND-SOIR',
    name: 'Grand Soir Eau De Parfum',
    brand: 'Maison Francis Kurkdjian',
    family: 'amber',
    familyNameVi: 'Amber & Gourmand Quyến Rũ',
    vialPrice: 190000,
    tube5mlPrice: 380000,
    image:
      'https://images.unsplash.com/photo-1547887537-6158d64c35b3?q=80&w=800&auto=format&fit=crop',
    keyNotes: 'Nhựa bồ đề Xiêm, Đậu Tonka Brazil, Hổ phách hoàng hôn Paris',
  },
];

export const DECANT_REVIEWS: DecantReview[] = [
  {
    id: 'REV-01',
    authorName: 'Minh Thảo',
    authorTitle: 'Giám đốc Sáng tạo, Hà Nội',
    avatar:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=300&auto=format&fit=crop',
    rating: 5,
    purchasedProduct: 'Đã mua Baccarat 540 Chiết 10ml',
    content:
      '“Từng sợ mua phải hàng pha tạp trôi nổi. Nhưng khi nhận chai chiết 10ml từ AUTHENTIC với tem xi lanh niêm phong và vỏ nhôm vàng sang trọng, xịt thử so với chai gốc ở sân bay Paris không khác một milimet nào. Cực kỳ an tâm!”',
  },
  {
    id: 'REV-02',
    authorName: 'Quốc Bảo',
    authorTitle: 'Kiến Trúc Sư, TP. Hồ Chí Minh',
    avatar:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=300&auto=format&fit=crop',
    rating: 5,
    purchasedProduct: 'Đã dùng Voucher bù Fullbox',
    content:
      '“Chính sách trừ lại 100% tiền ống chiết 10ml khi mua chai Full 100ml quá đỗi tuyệt vời! Mình thử trước 2 tuần thấy bám tỏa cực kỳ hợp thời tiết văn phòng, tuần sau nâng cấp ngay chai Fullbox seal hãng được trừ thẳng 890k.”',
  },
  {
    id: 'REV-03',
    authorName: 'Hoàng Yến',
    authorTitle: 'Content Creator & Fragrance Reviewer',
    avatar:
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=300&auto=format&fit=crop',
    rating: 5,
    purchasedProduct: 'Đã mua Discovery Set 3 Mùi',
    content:
      '“Với người sưu tập nước hoa Niche, việc có đơn vị chiết chuẩn áp suất như AUTHENTIC Atelier giúp tiết kiệm hàng chục triệu để test mùi trước khi mua full size. Rất hài lòng về độ uy tín và phong thái phục vụ hoàng gia.”',
  },
];

