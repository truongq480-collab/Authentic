/**
 * @file perfumes.mock.ts
 * @description Kho dữ liệu giả lập các dòng nước hoa Niche & Haute Parfumerie kinh điển.
 * Tất cả các biến thể chiết (2ml, 5ml, 10ml, 20ml, Fullbox) được tính toán tự động
 * theo công thức Dynamic ML Multiplier Formula và gán mã vạch Barcode chuẩn quầy POS.
 * Sử dụng bộ hình ảnh studio tỷ lệ 3:4 chuẩn hóa từ Stitch Haute Parfumerie Design System.
 */

import { Product } from '../../../app/core/models/product.model';
import { generateAllDecantVariants } from '../../../app/core/utils/decant-pricing.util';

export const MOCK_PERFUMES: Product[] = [
  {
    id: 'PROD-MFK-BR540-EXT',
    name: 'Baccarat Rouge 540 Extrait de Parfum',
    brand: 'Maison Francis Kurkdjian',
    concentration: 'Extrait',
    gender: 'Unisex',
    origin: 'Pháp',
    releaseYear: 2017,
    perfumer: 'Francis Kurkdjian',
    scentFamily: ['Oriental', 'Floral'],
    scentNotes: {
      top: ['Hoa nghệ tây (Saffron)', 'Hạnh nhân đắng Ma-rốc (Bitter Almond)'],
      middle: ['Hoa nhài Grandiflorum Ai Cập', 'Gỗ tuyết tùng Virginia (Cedarwood)'],
      base: ['Long diên hương (Ambergris)', 'Gỗ xạ hương (Woody Musk)'],
    },
    description:
      'Tuyệt tác mùi hương xa hoa bậc nhất thế giới của nhà Maison Francis Kurkdjian. Phiên bản Extrait đẩy nồng độ tinh dầu lên mức cực đại, mang đến sự quyến rũ ngọt ngào như kẹo bông cháy hòa quyện cùng hổ phách quý tộc và hạnh nhân đắng sang trọng.',
    thumbnail:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuB47a_WpPMSbAnE_6T4jARn9z_b7-IJ-L4SjhYWViJQJLbTdBad0T7Ed5UBQzM90EwSM5K9PxNL_hAXWfmLOX8j3dudDzV7Z0paQX_zslsOx1Emr7oqKLN2CnBfPlmpbulzvA6kAfyjmxItbxCVlYuCjjx7ehq93y9mwBNTAV9yFRSZFOeHkuoaBQfLqbLsK6P5B-bM3w0szWwN0riqQ0T6DNf4Ax7lDlVlK9AllxV8b7cSgXoi0Fhl-g',
    images: [
      'https://lh3.googleusercontent.com/aida-public/AB6AXuD_80UapFtiX00hxD5KxfU_Fzn-MnhVyZL2rMUlAdT0HKwZiSayGGYscTIMtBTnTmQs8KXNwxzHPSQv0kpz0s8CTAronHhtHjdFBVr42es5qQFDv1LjCFgeMtfhez_qffpWVv121ZeeG6k_cE6msBc3VuboaeLskSMGYxtru2hlDJLmyEvMoYIl8g_AKVX-p9B1SEedELxj8c-VDH1rjPbaTDgR2f54VTX8RXPnCwASjpfqVgFLNyKfoQ',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAzMroKhcYOrikR0ETQqpVEOtpQIhOQ8h7GKdNlrNlVvfEE0tik8xZLTknJ4nmXRorJrd4C6ULTrwTZEgCM2MJJeeYejUinWN05LV1UneJ4Tt3p2LLCWYXznr728JqU7RbzSrxu-FJH12XB8Ct-MDnMrq2Dfqxe-ao8uPWO49cRRXUQHJjVENSRTm3SFu94UZIiuz3_G6Zb_YJaaBqglJHfT205PZr4T5kewUoixQLEwKL1U-UOogEsAQ',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCQrgOdFjC6l7WRFFdRsO2AWBu9YyepAyWwsipWqkM1vQmubvqpRyAII3wLjO9db11IGiDXU3QAgACY5lFx_Cz9kIQR_hRcY7lxjEpksYwUX5RNTnbDdNfXkbgKxcRg2Nd9GAmoVZyISaXDo-UOy8sMoyFbRY4h7InTNwS8Exdrvw7dY8wwugpvRFw8uzq6vtaQNdcpsMzoZxA3yc2Ex2YaK05dQuTpfnXt7VqibA58O2-HxTA597ho3A',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDj5LAmKf_7aUNwnsPczY93FFiW6yvxRsAlwtWUETINDQt2Z4ZXw5FhuvdYeNiFbnNer4sMAoYQ5OKQHL23s0yB_j8OAXs5WdHBdbZ5tZXQE51k2lax4Yzr77fiAeJV78X498Y-kdoxyaD30l8g8EoHtCZ4paPY2GG2z2e-u3dXOVnHe5dvwCkcJ8cufSK7m0ldg_9bss6mh5g4713OXzkQQ3SwtgThcdMt1UBSsYSvJ_1OJbLOyOFUeA',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBzcIlDchULFGCPmQVv0litkbtsFRMICCnerC_3rf09OaJfYy19R2vFqj-OjmyHsdVjcMVipiejpK7JAuzE9gS4HVnqht9fvmLloBV9RZam37algBjmKUlgeTHiuYIb0NDlgIUKVCU7rUmCb6UVsceghz5bPov9ERy9_jCSr-O-G3-lb3W7I1gl-mHIpN-4vufLTdDfhLpzmN69pRlyIAvLQCSuyYYfthpI5ESwa4iDwNunRO4j5GgyzA',
    ],
    originalVolumeMl: 70,
    fullboxPrice: 8900000,
    variants: generateAllDecantVariants('MFK-BR540-EXT', 8900000, 70),
    rating: 4.9,
    reviewCount: 328,
    isFeatured: true,
    isActive: true,
  },
  {
    id: 'PROD-LELABO-S33',
    name: 'Santal 33 Eau de Parfum',
    brand: 'Le Labo',
    concentration: 'EDP',
    gender: 'Unisex',
    origin: 'Mỹ',
    releaseYear: 2011,
    perfumer: 'Frank Voelkl',
    scentFamily: ['Woody', 'Aromatic'],
    scentNotes: {
      top: ['Bạch đậu khấu (Cardamom)', 'Hoa violet', 'Giấy cói (Papyrus)'],
      middle: ['Hoa diên vĩ (Iris)', 'Hổ phách (Amber)'],
      base: ['Gỗ đàn hương Úc (Sandalwood)', 'Gỗ tuyết tùng (Cedarwood)', 'Da thuộc (Leather)'],
    },
    description:
      'Biểu tượng văn hóa đại chúng của New York đương đại. Santal 33 tái hiện bầu không khí tự do phóng khoáng của miền Tây nước Mỹ với mùi khói gỗ đàn hương hun nhẹ, hòa cùng thảo mộc khô và da thuộc mộc mạc đẳng cấp.',
    thumbnail:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDMagf3191w4MJKap5jzgBqLJcwhpRG3RnRyVP3AWMHYJ30fyf1RYGqbUd8g66ocCUf_0EiJASgClFMdMpsJTeqEVHz9z9unaQiQSKO5b-KJxMS7GhUmg7lyNaeRqnc4Mwh4k6BTi-8UmT1VcJnsU2dmx2zWjfV4W2SJryQ9Rvj_wUjoCPy1AOfJxMkEQqvAr8L0dFBjI4BYkSuuratajoSFi_cTm8NG3nUDhNLItqQg2Sqq1HJ9Kj1mQ',
    images: [
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDMagf3191w4MJKap5jzgBqLJcwhpRG3RnRyVP3AWMHYJ30fyf1RYGqbUd8g66ocCUf_0EiJASgClFMdMpsJTeqEVHz9z9unaQiQSKO5b-KJxMS7GhUmg7lyNaeRqnc4Mwh4k6BTi-8UmT1VcJnsU2dmx2zWjfV4W2SJryQ9Rvj_wUjoCPy1AOfJxMkEQqvAr8L0dFBjI4BYkSuuratajoSFi_cTm8NG3nUDhNLItqQg2Sqq1HJ9Kj1mQ',
    ],
    originalVolumeMl: 100,
    fullboxPrice: 7200000,
    variants: generateAllDecantVariants('LELABO-S33', 7200000, 100),
    rating: 4.8,
    reviewCount: 245,
    isFeatured: true,
    isActive: true,
  },
  {
    id: 'PROD-TF-OUDWOOD',
    name: 'Oud Wood Eau de Parfum',
    brand: 'Tom Ford',
    concentration: 'EDP',
    gender: 'Unisex',
    origin: 'Mỹ',
    releaseYear: 2007,
    perfumer: 'Richard Herpin',
    scentFamily: ['Woody', 'Oriental'],
    scentNotes: {
      top: ['Gỗ cẩm lai (Rosewood)', 'Bạch đậu khấu', 'Tiêu Tứ Xuyên'],
      middle: ['Gỗ trầm hương (Oud)', 'Gỗ đàn hương', 'Cỏ hương bài (Vetiver)'],
      base: ['Đậu Tonka', 'Vani (Vanilla)', 'Hổ phách'],
    },
    description:
      'Thuộc bộ sưu tập Private Blend trứ danh của Tom Ford. Oud Wood là hiện thân của sự lịch lãm, quyền lực và bí ẩn. Trầm hương quý hiếm kết hợp với các loại gỗ ngoại lai tạo nên bản hòa âm trầm ấm mượt mà khó cưỡng.',
    thumbnail:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAnMSaktUOvMHAGZiMOYYDnOG0FDt8R8JjB6ZO5a1rsuznHY_j-OX6Z80p8knOL78htn8lrH8i8mP2IGp8NRqksf-92X1yZF4l9t0UwfwCWwqriRzinZzwbwbT2mS2U0N2SQYYZwhdAfPx1OifQst7y2NcLU63X0RIoHBp-Ej1Z5NpViq6_HwdO27vksDQBrX9hvCSqHjbjKURuFj3FIUiN-2OGLp52oLP3CudWESkTGPfhpuK3EKc9-Q',
    images: [
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAnMSaktUOvMHAGZiMOYYDnOG0FDt8R8JjB6ZO5a1rsuznHY_j-OX6Z80p8knOL78htn8lrH8i8mP2IGp8NRqksf-92X1yZF4l9t0UwfwCWwqriRzinZzwbwbT2mS2U0N2SQYYZwhdAfPx1OifQst7y2NcLU63X0RIoHBp-Ej1Z5NpViq6_HwdO27vksDQBrX9hvCSqHjbjKURuFj3FIUiN-2OGLp52oLP3CudWESkTGPfhpuK3EKc9-Q',
    ],
    originalVolumeMl: 100,
    fullboxPrice: 7800000,
    variants: generateAllDecantVariants('TF-OUDWOOD', 7800000, 100),
    rating: 4.9,
    reviewCount: 198,
    isFeatured: true,
    isActive: true,
  },
  {
    id: 'PROD-CREED-AVENTUS',
    name: 'Aventus Eau de Parfum',
    brand: 'Creed',
    concentration: 'EDP',
    gender: 'Men',
    origin: 'Pháp',
    releaseYear: 2010,
    perfumer: 'Olivier Creed & Erwin Creed',
    scentFamily: ['Citrus', 'Aromatic'],
    scentNotes: {
      top: ['Dứa nướng khói (Pineapple)', 'Cam Bergamot', 'Nho đen', 'Táo xanh'],
      middle: ['Gỗ bạch dương (Birch)', 'Hoắc hương (Patchouli)', 'Hoa nhài Ma-rốc', 'Hoa hồng'],
      base: ['Xạ hương (Musk)', 'Rêu sồi (Oakmoss)', 'Long diên hương', 'Vani'],
    },
    description:
      'Vị vua của thế giới nước hoa nam giới, tượng trưng cho sức mạnh, danh vọng và thành công của Hoàng đế Napoléon. Nốt hương dứa nướng khói trứ danh mở đầu tươi sáng rồi dần chuyển sang tầng hương gỗ phong trần kiêu hãnh.',
    thumbnail:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuClqyd0My9XYb9-BfVP1fwd5Rlre48YzJhztlAiXysfwLJ3MPSTQNpKTlMDYoI4YzHbNYN9vNhacanS1lGI7gOB4o0JjCCdjA0mxWTdXDMwuRv4-LxDtnn9iS3lH4vX4zDrynpRbWYKWAe-5EHicNwqxGnSpqP5Zsd0a3Kp3vwjg3qOIf7plgBExxassZYbPbBV2UY06_a-iXKHoEBT4Y94UAbHVIWhiFMyuxnGz94F3Y6Zdg9H0Ze2qA',
    images: [
      'https://lh3.googleusercontent.com/aida-public/AB6AXuClqyd0My9XYb9-BfVP1fwd5Rlre48YzJhztlAiXysfwLJ3MPSTQNpKTlMDYoI4YzHbNYN9vNhacanS1lGI7gOB4o0JjCCdjA0mxWTdXDMwuRv4-LxDtnn9iS3lH4vX4zDrynpRbWYKWAe-5EHicNwqxGnSpqP5Zsd0a3Kp3vwjg3qOIf7plgBExxassZYbPbBV2UY06_a-iXKHoEBT4Y94UAbHVIWhiFMyuxnGz94F3Y6Zdg9H0Ze2qA',
    ],
    originalVolumeMl: 100,
    fullboxPrice: 8500000,
    variants: generateAllDecantVariants('CREED-AVENTUS', 8500000, 100),
    rating: 4.9,
    reviewCount: 412,
    isFeatured: true,
    isActive: true,
  },
  {
    id: 'PROD-KILIAN-ANGELS-SHARE',
    name: "Angels' Share Eau de Parfum",
    brand: 'Kilian Paris',
    concentration: 'EDP',
    gender: 'Unisex',
    origin: 'Pháp',
    releaseYear: 2020,
    perfumer: 'Benoist Lapouza',
    scentFamily: ['Gourmand', 'Oriental'],
    scentNotes: {
      top: ['Rượu Cognac thượng hạng (Fine Cognac)'],
      middle: ['Quế (Cinnamon)', 'Đậu Tonka', 'Gỗ sồi thùng ủ rượu (Oak)'],
      base: ['Kẹo Praline', 'Vani', 'Gỗ đàn hương'],
    },
    description:
      'Lấy cảm hứng từ phần rượu bốc hơi lên bầu trời trong những thùng ủ gỗ sồi mà người Pháp gọi là "Phần của những thiên thần" (La part des anges). Mùi hương quyến rũ ngọt ngào như một ly rượu Cognac quế ấm nồng trong đêm đông.',
    thumbnail:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCRRrPZZ87-bcEp81Xfqe0UrXRYPFnartF9mi0lJo3Wwtmggte0uW4394WGi0JyLUsnyH8_ZlPsBU6E8TOgKqMDFDcJ5t-vK7RYps8s3HFsYNNMVJz2wIzENKQnf1ArNUDk5LADMEee9kwXnXY2HDBW1eQ4gFv3CoAgPZTVThNx3QCoeUHMJ23V1lyA0NqO8-J_CuJ5kjug_FWx9F3afko-TliO15tDFsPPEhakWbmAwCu2MsAEpYuaTw',
    images: [
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCRRrPZZ87-bcEp81Xfqe0UrXRYPFnartF9mi0lJo3Wwtmggte0uW4394WGi0JyLUsnyH8_ZlPsBU6E8TOgKqMDFDcJ5t-vK7RYps8s3HFsYNNMVJz2wIzENKQnf1ArNUDk5LADMEee9kwXnXY2HDBW1eQ4gFv3CoAgPZTVThNx3QCoeUHMJ23V1lyA0NqO8-J_CuJ5kjug_FWx9F3afko-TliO15tDFsPPEhakWbmAwCu2MsAEpYuaTw',
    ],
    originalVolumeMl: 50,
    fullboxPrice: 5600000,
    variants: generateAllDecantVariants('KILIAN-ANGELS-SHARE', 5600000, 50),
    rating: 4.9,
    reviewCount: 184,
    isFeatured: true,
    isActive: true,
  },
  {
    id: 'PROD-XERJOFF-NAXOS',
    name: '1861 Naxos Eau de Parfum',
    brand: 'Xerjoff',
    concentration: 'EDP',
    gender: 'Unisex',
    origin: 'Ý',
    releaseYear: 2015,
    perfumer: 'Sergio Momo',
    scentFamily: ['Aromatic', 'Gourmand'],
    scentNotes: {
      top: ['Cam Bergamot', 'Chanh vàng Sicili', 'Hoa oải hương'],
      middle: ['Mật ong hoa trắng (Honey)', 'Quế Ceylon', 'Hoa nhài Sambac', 'Hạt Cashmeran'],
      base: ['Lá thuốc lá (Tobacco leaf)', 'Đậu Tonka', 'Vani Madagascar'],
    },
    description:
      'Tôn vinh vẻ đẹp tráng lệ và nắng ấm vùng biển Địa Trung Hải của đảo Sicilia. Naxos hòa quyện vị ngọt của mật ong hữu cơ cùng hương thuốc lá êm dịu và quế ấm, tạo nên vẻ đẹp vương giả không thể sao chép.',
    thumbnail:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCZ3N5S_EaNvQx3eqhFbD5BmHyIpn9YzwPMiljRJ8HT8pl55Sh2nz49HTwxIxysNCSZgCGHjNbGbUhw0VICnmkKG4iei2m0tqm7xzPHmOeTLFUBoEuVfB6emfVqdmsoIxtqx6t9lZumzYE-cL_9v8GQvzBRv7GL7vKPVhqJDMOvPi9cOtfM22e9z4y8kJ2hYzqBCn-SzFPWMkzUQgJgQdgkowknx9LK29PGZzuKLboGAg-KXbjCYhmLgA',
    images: [
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCZ3N5S_EaNvQx3eqhFbD5BmHyIpn9YzwPMiljRJ8HT8pl55Sh2nz49HTwxIxysNCSZgCGHjNbGbUhw0VICnmkKG4iei2m0tqm7xzPHmOeTLFUBoEuVfB6emfVqdmsoIxtqx6t9lZumzYE-cL_9v8GQvzBRv7GL7vKPVhqJDMOvPi9cOtfM22e9z4y8kJ2hYzqBCn-SzFPWMkzUQgJgQdgkowknx9LK29PGZzuKLboGAg-KXbjCYhmLgA',
    ],
    originalVolumeMl: 100,
    fullboxPrice: 6500000,
    variants: generateAllDecantVariants('XERJOFF-NAXOS', 6500000, 100),
    rating: 4.9,
    reviewCount: 215,
    isFeatured: true,
    isActive: true,
  },
  {
    id: 'PROD-LELABO-A13',
    name: 'Another 13 Eau de Parfum',
    brand: 'Le Labo',
    concentration: 'EDP',
    gender: 'Unisex',
    origin: 'Mỹ',
    releaseYear: 2010,
    perfumer: 'Nathalie Lorson',
    scentFamily: ['Woody', 'Oriental'],
    scentNotes: {
      top: ['Quả lê tươi', 'Quả táo', 'Chi cam chanh'],
      middle: ['Hạt ambrette', 'Rêu sồi', 'Hoa nhài'],
      base: ['Iso E Super', 'Cetalox (Long diên hương tổng hợp)', 'Cây vông vang'],
    },
    description:
      'Cái bắt tay kỳ diệu giữa Le Labo và tạp chí AnOther. Another 13 là mùi hương "skin scent" tối thượng – hòa quyện vào làn da bạn để tạo nên một mùi hương riêng biệt, sạch sẽ như trang sách mới, nửa ấm áp nửa lạnh lùng.',
    thumbnail:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuADn3rPFj0jfaCKdJMju_WjNHYGlt6cj68oW0gy0JqwppR-OfJOxjfGKS7zv6MPyTyC5M3V2altGe9p5xchY-AKKt0GKoVw7wqsFxJvB-06bjCy06iUrqnD1HQ-fOqIjS4r977wG5iKlVs2GkUbxcfDt6ZFcDBK2z1Y6-nl0fjQ3YplbTVR0hX7PhhBu3lZ79U2HvexEcRuXhfQo5RnPUHHS6QSrHyvxui1sRAU3XA95ReD-a00QHrkHA',
    images: [
      'https://lh3.googleusercontent.com/aida-public/AB6AXuADn3rPFj0jfaCKdJMju_WjNHYGlt6cj68oW0gy0JqwppR-OfJOxjfGKS7zv6MPyTyC5M3V2altGe9p5xchY-AKKt0GKoVw7wqsFxJvB-06bjCy06iUrqnD1HQ-fOqIjS4r977wG5iKlVs2GkUbxcfDt6ZFcDBK2z1Y6-nl0fjQ3YplbTVR0hX7PhhBu3lZ79U2HvexEcRuXhfQo5RnPUHHS6QSrHyvxui1sRAU3XA95ReD-a00QHrkHA',
    ],
    originalVolumeMl: 100,
    fullboxPrice: 7200000,
    variants: generateAllDecantVariants('LELABO-A13', 7200000, 100),
    rating: 4.8,
    reviewCount: 167,
    isFeatured: false,
    isActive: true,
  },
  {
    id: 'PROD-BYREDO-BLANCHE',
    name: 'Blanche Eau de Parfum',
    brand: 'Byredo',
    concentration: 'EDP',
    gender: 'Unisex',
    origin: 'Thụy Điển',
    releaseYear: 2009,
    perfumer: 'Jérôme Epinette',
    scentFamily: ['Floral', 'Aromatic'],
    scentNotes: {
      top: ['Hương An-đê-hít (Aldehydes)', 'Hoa hồng trắng', 'Hạt tiêu hồng'],
      middle: ['Hoa mẫu đơn', 'Hoa violet', 'Hoa cam châu Phi'],
      base: ['Xạ hương trắng', 'Gỗ đàn hương', 'Hương gỗ sạch'],
    },
    description:
      'Tác phẩm tôn vinh sự tinh khiết tuyệt đối của nhà sáng lập Ben Gorham dành tặng người vợ. Blanche gợi nhắc cảm giác đắm mình trong tấm drap giường lụa trắng giặt sạch phơi dưới ánh nắng sớm mùa xuân Bắc Âu.',
    thumbnail:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuATco8Ners499jIbWk4tr4cflt5TwDtmGmAMgn4IGOgWbVJ1i1xlZaXW0G0ovj7tDPALnzG4cGPdfrVqdZV4nunGDXjS-uUF5KCcxT9Lntipdi1QvCUtLbRf51f4X4ztuW5fYqBHyWEn4Q5Gig_E9iaW0DuWs88eemnlJlaL1YzEhpxwTFSn31OD6cDludaG0_6XBG7H9UyUSEYDI0TACzo743LhTOEtINu2_ZQV5jKUM1xxUq_sxP97A',
    images: [
      'https://lh3.googleusercontent.com/aida-public/AB6AXuATco8Ners499jIbWk4tr4cflt5TwDtmGmAMgn4IGOgWbVJ1i1xlZaXW0G0ovj7tDPALnzG4cGPdfrVqdZV4nunGDXjS-uUF5KCcxT9Lntipdi1QvCUtLbRf51f4X4ztuW5fYqBHyWEn4Q5Gig_E9iaW0DuWs88eemnlJlaL1YzEhpxwTFSn31OD6cDludaG0_6XBG7H9UyUSEYDI0TACzo743LhTOEtINu2_ZQV5jKUM1xxUq_sxP97A',
    ],
    originalVolumeMl: 100,
    fullboxPrice: 6200000,
    variants: generateAllDecantVariants('BYREDO-BLANCHE', 6200000, 100),
    rating: 4.8,
    reviewCount: 204,
    isFeatured: false,
    isActive: true,
  },
  {
    id: 'PROD-DIPTYQUE-TAMDAO',
    name: 'Tam Dao Eau de Parfum',
    brand: 'Diptyque',
    concentration: 'EDP',
    gender: 'Unisex',
    origin: 'Pháp',
    releaseYear: 2013,
    perfumer: 'Daniel Moliere',
    scentFamily: ['Woody'],
    scentNotes: {
      top: ['Gỗ bách Ý (Italian Cypress)', 'Hoa sim (Myrtle)', 'Hoa hồng'],
      middle: ['Gỗ đàn hương Goa (Goa Sandalwood)', 'Gỗ tuyết tùng'],
      base: ['Gỗ cẩm lai Brazil', 'Hổ phách', 'Xạ hương trắng', 'Gia vị ấm'],
    },
    description:
      'Ký ức thời thơ ấu của nhà đồng sáng lập Yves Coueslant tại vùng núi Tam Đảo (Việt Nam). Mùi hương gỗ đàn hương Goa linh thiêng, thanh tịnh như làn sương sớm lướt qua những cánh rừng nhiệt đới cổ thụ.',
    thumbnail:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuB-2Ns29rxnFDlYY4HnIbcPuYB89LTHt4u0v4ymZsO8MYmUNdyqtRfuqIW1EVaxCWgUCK22FHjOXAu5zIHz3iT2EjlHUHrDlG2UoM5tul4nwPTQRsdtFAXIi_Wibl9LxOgCXsspIP9Mt-xweHAmwNMOIgGwwkmzldEKXWPFnx1dqpRBwb0loO9IZw6FFEuRqvbsswJbAi47PILmcWwFrjo6Q9O9lZaMQawJOvGXCoTHC4RHOSmaXpUJrQ',
    images: [
      'https://lh3.googleusercontent.com/aida-public/AB6AXuB-2Ns29rxnFDlYY4HnIbcPuYB89LTHt4u0v4ymZsO8MYmUNdyqtRfuqIW1EVaxCWgUCK22FHjOXAu5zIHz3iT2EjlHUHrDlG2UoM5tul4nwPTQRsdtFAXIi_Wibl9LxOgCXsspIP9Mt-xweHAmwNMOIgGwwkmzldEKXWPFnx1dqpRBwb0loO9IZw6FFEuRqvbsswJbAi47PILmcWwFrjo6Q9O9lZaMQawJOvGXCoTHC4RHOSmaXpUJrQ',
    ],
    originalVolumeMl: 75,
    fullboxPrice: 5100000,
    variants: generateAllDecantVariants('DIPTYQUE-TAMDAO', 5100000, 75),
    rating: 4.8,
    reviewCount: 189,
    isFeatured: false,
    isActive: true,
  },
];
