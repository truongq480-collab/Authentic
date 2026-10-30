/**
 * @file decants.mock.ts
 * @description Mock data hoàn chỉnh cho phân hệ Decant Privé Atelier:
 * Curated Coffret Sets (Hộp 3-5 ống), Signature Refill Station (10ml-20ml),
 * Skin Chemistry Tester Vials (2ml-5ml) và Khách hàng đánh giá.
 */

import {
  DiscoveryCoffretSet,
  RefillProduct,
  SkinTesterOption,
  FragranceFamilySample,
  DecantReview,
} from '../../../app/features/decant/models/decant.model';

export const MOCK_COFFRET_SETS: DiscoveryCoffretSet[] = [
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
      'https://lh3.googleusercontent.com/aida-public/AB6AXuA2koD7iEyNnWsRsN0x_7UNlBltXmt3jGebAOUvco3a4RQr-RqOz_hQTE1KaBpxwZmw0i55I78B3sHN07kH68XY_YDxR3mHNkBXHtg6DRXX8U7Sd7-AhJux_viLrYKRHZZq8_YBEDUrrWmn14ObqdmnuYuyl8Rb3ONqolZRc7uiVIWl0Wd588B6Ho33zSGSL2HrloxbVR2BkWHs0vnzYkgA8EAcyXv0XYZ7gHHoBQQexigVBLbd9RmV9Q',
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
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBOGkGx6PmQare_l-ChOMewWAOT8KMREBs1hB7xv868sq6v0R202dBomYuzM2RJgiqeIGjON4jA1kF7Z5S-wO50o155Gi6rtpkWy99gpGIDO5tLe-q9ybYvImUc0cBY4qKt3Hn16ZNpMD6r3hat_E9N4DNXquhoWBMCV34UsTiW1z29WY-p4kQWyT4kkDejPrtXU_PydJVeaqIFpJGDeC_gTkc0UZrfyPt_Mo_KUt6nenf3YElug_dmNQ',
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
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBhnehprYQq00_RoiwoerPlEKHj8YuOUX-bJWg_j0BYX9c0NeURIAf8XW7BMxfEwh-E9qfRct-i9b_eBkKCOJPzp-uli9ZHqbA8JqTkEzsPuBtbOUZY0tQDwCsIJ0KURXTgN_LRjER8yzAh2fu7hlYjmiO4HqwUP-t9Zu4r_yjurRkqRwd7hzP4aQjd_CpwhLT8W_6wjmyISxisdQ6gxVcJfVurkA9tvX7J5xUxJojXNAAWhvqpMR5xng',
    items: [
      { brand: 'Le Labo', name: 'Santal 33 Eau De Parfum', productId: 'PROD-LELABO-S33' },
      { brand: 'Tom Ford', name: 'Ombré Leather EDP', productId: 'PROD-TF-OMBRE-LEATHER' },
      { brand: 'Maison Margiela', name: 'Jazz Club', productId: 'PROD-MM-JAZZ-CLUB' },
    ],
    description:
      'Hòa trộn giữa khói gỗ bạch dương, da thuộc bụi bặm và thuốc lá ngâm rượu rum, tôn vinh cá tính độc lập, mạnh mẽ.',
  },
];

export const MOCK_REFILL_PRODUCTS: RefillProduct[] = [
  {
    id: 'REFILL-BR540-EXT',
    productId: 'PROD-MFK-BR540-EXT',
    brand: 'Maison Francis Kurkdjian',
    name: 'Baccarat 540 Extrait (Refill)',
    notesSummary: 'Hạnh nhân đắng, Nghệ tây, Gỗ tuyết tùng',
    badgeTag: 'Signature Refill',
    batchTag: 'Nồng độ Extrait',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBOGkGx6PmQare_l-ChOMewWAOT8KMREBs1hB7xv868sq6v0R202dBomYuzM2RJgiqeIGjON4jA1kF7Z5S-wO50o155Gi6rtpkWy99gpGIDO5tLe-q9ybYvImUc0cBY4qKt3Hn16ZNpMD6r3hat_E9N4DNXquhoWBMCV34UsTiW1z29WY-p4kQWyT4kkDejPrtXU_PydJVeaqIFpJGDeC_gTkc0UZrfyPt_Mo_KUt6nenf3YElug_dmNQ',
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
      'https://lh3.googleusercontent.com/aida-public/AB6AXuA2koD7iEyNnWsRsN0x_7UNlBltXmt3jGebAOUvco3a4RQr-RqOz_hQTE1KaBpxwZmw0i55I78B3sHN07kH68XY_YDxR3mHNkBXHtg6DRXX8U7Sd7-AhJux_viLrYKRHZZq8_YBEDUrrWmn14ObqdmnuYuyl8Rb3ONqolZRc7uiVIWl0Wd588B6Ho33zSGSL2HrloxbVR2BkWHs0vnzYkgA8EAcyXv0XYZ7gHHoBQQexigVBLbd9RmV9Q',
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
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBhnehprYQq00_RoiwoerPlEKHj8YuOUX-bJWg_j0BYX9c0NeURIAf8XW7BMxfEwh-E9qfRct-i9b_eBkKCOJPzp-uli9ZHqbA8JqTkEzsPuBtbOUZY0tQDwCsIJ0KURXTgN_LRjER8yzAh2fu7hlYjmiO4HqwUP-t9Zu4r_yjurRkqRwd7hzP4aQjd_CpwhLT8W_6wjmyISxisdQ6gxVcJfVurkA9tvX7J5xUxJojXNAAWhvqpMR5xng',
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
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAwWnIcgA6qakBOK2_Fy9ESRyU3sKVdnwbqfIdmPYiywqHoufgBsUTCHmBJ-f-uvhEmK1Vka8vcaX5QlrSZtcrklduPx9rB2JKqX0Id3SJ9yoRNln-FVxPdNCyTfCEPc-HtzKdqVZr9bK4jiQf5TVLV84ZK8hMtb82vpb4z0bxHtneXd-KMtaYExq6dBrqvlFlanI0Tz9_8rUzzDqVT84mxEnoZYTiOU0mV4QdVJPbgPfeUiq4fhy0reQ',
    variants: {
      '10ml': { price: 650000, volumeMl: 10, label: '10ml · 650.000₫' },
      '20ml': { price: 1250000, volumeMl: 20, label: '20ml · 1.250.000₫' },
    },
  },
];

export const MOCK_SKIN_TESTER_OPTIONS: SkinTesterOption[] = [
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
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAwWnIcgA6qakBOK2_Fy9ESRyU3sKVdnwbqfIdmPYiywqHoufgBsUTCHmBJ-f-uvhEmK1Vka8vcaX5QlrSZtcrklduPx9rB2JKqX0Id3SJ9yoRNln-FVxPdNCyTfCEPc-HtzKdqVZr9bK4jiQf5TVLV84ZK8hMtb82vpb4z0bxHtneXd-KMtaYExq6dBrqvlFlanI0Tz9_8rUzzDqVT84mxEnoZYTiOU0mV4QdVJPbgPfeUiq4fhy0reQ',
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
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDpWPld4JaUKcT4hO7-mGy3LWUyHTLq_Vk0hyMvhSYxWNW0PCV4YHdWvkOzV_o3Ask_UkC0J7sHkyIPxZoImqL9Ezn-LTtuxn8C3LmVDGNq967XDO_AZUQx-wKk2LVzF7L2WlzfKe9j14Grjjy3y1cfsFLS0pxdEpCCsVLuNUefWykZPjnh79q-4-1YRastL90Lku0VBEE66Df3qP2mGoRRukPcWoSRLS8boEQJJ5XrGbbeGjAYOy3KkA',
  },
];

export const MOCK_FRAGRANCE_FAMILY_SAMPLES: FragranceFamilySample[] = [
  // Citrus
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
      'https://lh3.googleusercontent.com/aida-public/AB6AXuA2koD7iEyNnWsRsN0x_7UNlBltXmt3jGebAOUvco3a4RQr-RqOz_hQTE1KaBpxwZmw0i55I78B3sHN07kH68XY_YDxR3mHNkBXHtg6DRXX8U7Sd7-AhJux_viLrYKRHZZq8_YBEDUrrWmn14ObqdmnuYuyl8Rb3ONqolZRc7uiVIWl0Wd588B6Ho33zSGSL2HrloxbVR2BkWHs0vnzYkgA8EAcyXv0XYZ7gHHoBQQexigVBLbd9RmV9Q',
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
      'https://lh3.googleusercontent.com/aida-public/AB6AXuA2koD7iEyNnWsRsN0x_7UNlBltXmt3jGebAOUvco3a4RQr-RqOz_hQTE1KaBpxwZmw0i55I78B3sHN07kH68XY_YDxR3mHNkBXHtg6DRXX8U7Sd7-AhJux_viLrYKRHZZq8_YBEDUrrWmn14ObqdmnuYuyl8Rb3ONqolZRc7uiVIWl0Wd588B6Ho33zSGSL2HrloxbVR2BkWHs0vnzYkgA8EAcyXv0XYZ7gHHoBQQexigVBLbd9RmV9Q',
    keyNotes: 'Trà xanh tuyết sơn, Cam bergamot, Nho đen Hy Lạp',
  },
  // Floral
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
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBOGkGx6PmQare_l-ChOMewWAOT8KMREBs1hB7xv868sq6v0R202dBomYuzM2RJgiqeIGjON4jA1kF7Z5S-wO50o155Gi6rtpkWy99gpGIDO5tLe-q9ybYvImUc0cBY4qKt3Hn16ZNpMD6r3hat_E9N4DNXquhoWBMCV34UsTiW1z29WY-p4kQWyT4kkDejPrtXU_PydJVeaqIFpJGDeC_gTkc0UZrfyPt_Mo_KUt6nenf3YElug_dmNQ',
    keyNotes: 'Nghệ tây vàng, Hoa nhài Ai Cập, Hổ phách trắng',
  },
  // Woody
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
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBhnehprYQq00_RoiwoerPlEKHj8YuOUX-bJWg_j0BYX9c0NeURIAf8XW7BMxfEwh-E9qfRct-i9b_eBkKCOJPzp-uli9ZHqbA8JqTkEzsPuBtbOUZY0tQDwCsIJ0KURXTgN_LRjER8yzAh2fu7hlYjmiO4HqwUP-t9Zu4r_yjurRkqRwd7hzP4aQjd_CpwhLT8W_6wjmyISxisdQ6gxVcJfVurkA9tvX7J5xUxJojXNAAWhvqpMR5xng',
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
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBhnehprYQq00_RoiwoerPlEKHj8YuOUX-bJWg_j0BYX9c0NeURIAf8XW7BMxfEwh-E9qfRct-i9b_eBkKCOJPzp-uli9ZHqbA8JqTkEzsPuBtbOUZY0tQDwCsIJ0KURXTgN_LRjER8yzAh2fu7hlYjmiO4HqwUP-t9Zu4r_yjurRkqRwd7hzP4aQjd_CpwhLT8W_6wjmyISxisdQ6gxVcJfVurkA9tvX7J5xUxJojXNAAWhvqpMR5xng',
    keyNotes: 'Da thuộc Tuscany, Bạch đậu khấu, Hoa nhài Ả Rập',
  },
  // Amber & Gourmand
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
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAwWnIcgA6qakBOK2_Fy9ESRyU3sKVdnwbqfIdmPYiywqHoufgBsUTCHmBJ-f-uvhEmK1Vka8vcaX5QlrSZtcrklduPx9rB2JKqX0Id3SJ9yoRNln-FVxPdNCyTfCEPc-HtzKdqVZr9bK4jiQf5TVLV84ZK8hMtb82vpb4z0bxHtneXd-KMtaYExq6dBrqvlFlanI0Tz9_8rUzzDqVT84mxEnoZYTiOU0mV4QdVJPbgPfeUiq4fhy0reQ',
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
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBOGkGx6PmQare_l-ChOMewWAOT8KMREBs1hB7xv868sq6v0R202dBomYuzM2RJgiqeIGjON4jA1kF7Z5S-wO50o155Gi6rtpkWy99gpGIDO5tLe-q9ybYvImUc0cBY4qKt3Hn16ZNpMD6r3hat_E9N4DNXquhoWBMCV34UsTiW1z29WY-p4kQWyT4kkDejPrtXU_PydJVeaqIFpJGDeC_gTkc0UZrfyPt_Mo_KUt6nenf3YElug_dmNQ',
    keyNotes: 'Nhựa bồ đề Xiêm, Đậu Tonka Brazil, Hổ phách hoàng hôn Paris',
  },
];

export const MOCK_DECANT_REVIEWS: DecantReview[] = [
  {
    id: 'REV-01',
    authorName: 'Minh Thảo',
    authorTitle: 'Giám đốc Sáng tạo, Hà Nội',
    avatar:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBpKJKtMAIylFbAf2pYmX95E633k5Y7hah1gsngpw5s39MOCVBpsLppZMTPkUVgMYxm-jApQoHdj5trBfAPo-Mf2X8x4MpgQV9lwUVMQujaw3VN_sMJm33TrIhutF4j8oOHBfg-GbkHqm01Afxdg_2KDqzXcPBgUMVXTFIcwwZYfIwbGXLXlJGrcbuWKdf_DYJgtPm2aGHuf371VtUudRm6wZPT2jL1P9tunPmz7Q6vQbbpkaKAGkKG0A',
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
      'https://lh3.googleusercontent.com/aida-public/AB6AXuA7DHajHHWNErmvXEE0V2UEBc5Z91fu_fjCir7_hnjgQHCpQu-nmA6xGlwKwWCbZe2G71AZLr5M4-_o_QktvhpK8YwGg_5ed9hWSD_alziJki3tchzEMHsSti-oSZWi05TuwW_UDqoN6Aq7t9J9hwytX4xmhzRx1wHTDwrg8HpzTg-PLaOahISpAeedPQZvHgDUljOLHi4hVAUDllQ_6B3Na42oANDXXd_7POu5F_fxT892ttnr_xinHQ',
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
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAJEXMnE8lUDaAI06O1QuieDqLQJmBpVeOEsB7YrlN-OItASpEEnnUqafezrvGIMNb7L474Qw0_aZTafQIT17BKY441wpYZSNNw-u2YSBYK3kiLQUdUwP-4L23loUWJirMbzN7HK2j6yb-R92kup4eI5YMOBclXx8zWxGPXb9Hf_pZQZSn9wKxWy6wRuBfuKrxonZzENwZfwMEL24LbI551i8B4NuluuUk9LGnnw54GpmhHBoXqDvabTw',
    rating: 5,
    purchasedProduct: 'Đã mua Discovery Set 3 Mùi',
    content:
      '“Với người sưu tập nước hoa Niche, việc có đơn vị chiết chuẩn áp suất như AUTHENTIC Atelier giúp tiết kiệm hàng chục triệu để test mùi trước khi mua full size. Rất hài lòng về độ uy tín và phong thái phục vụ hoàng gia.”',
  },
];
