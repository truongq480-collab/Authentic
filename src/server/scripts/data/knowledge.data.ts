/**
 * @file knowledge.mock.ts
 * @description Dữ liệu mẫu chuẩn xác 100% cho Cẩm Nang Kiến Thức Nước Hoa Tinh Hoa
 * Nguồn: Stitch The Olfactory Journal
 */

import {
  CategoryOption,
  QuickMetric,
  SpotlightArticle,
  KnowledgePillar,
  AuthFakePoint,
  PopularArticle,
  RelatedDecantProduct,
} from '../../../app/features/knowledge/models/knowledge.model';

export const MOCK_KNOWLEDGE_CATEGORIES: CategoryOption[] = [
  { id: 'all', label: 'Tất cả bài viết' },
  { id: 'guide-sillage', label: 'Cẩm nang dùng & lưu hương' },
  { id: 'decant-preservation', label: 'Bảo quản nước hoa chiết' },
  { id: 'review-battle', label: 'Review & Phân tích mùi hương' },
  { id: 'trends-2025', label: 'Xu hướng hương thơm 2025' },
  { id: 'auth-fake', label: 'Phân biệt thật giả (Auth vs Fake)' },
];

export const MOCK_QUICK_METRICS: QuickMetric[] = [
  { value: '120+', label: 'Bài viết chuyên sâu' },
  { value: '100%', label: 'Kiểm chứng chuyên gia' },
  { value: '45.000+', label: 'Độc giả thường kỳ' },
  { value: '24h', label: 'Bí kíp lưu hương' },
];

export const MOCK_SPOTLIGHT_ARTICLE: SpotlightArticle = {
  badge: 'Chuyên Đề Độc Quyền',
  categoryTag: 'Cẩm Nang Lưu Hương',
  readTime: 'Đọc trong 5 phút',
  title: 'Bí Quyết Xịt Nước Hoa Lưu Hương Suốt Cả Ngày: Vị Trí Vàng & Kỹ Thuật Layering Đỉnh Cao',
  lead: 'Bạn có bao giờ tự hỏi vì sao mùi hương đắt đỏ lại biến mất chỉ sau 3 tiếng? Bí mật không nằm ở số lần xịt, mà ở cấu trúc rào cản lipid biểu bì và nghệ thuật phân tầng hương thơm giữa kem dưỡng trung tính với các nốt trầm xạ hương.',
  takeawayPoints: [
    'Quy tắc dưỡng ẩm bằng lotion không mùi trước 90 giây khi xịt.',
    '3 tọa độ nhiệt lý tưởng thay thế cho cổ tay bị ma sát.',
    'Kỹ thuật "Layering" phân lớp: Gourmand hòa quyện Woody.',
  ],
  author: {
    name: 'Hoàng Yến',
    role: 'Fragrance Evaluator • AUTHENTIC',
    avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuC7_ukFxbKs9uR1Sgudi4MXcMd0FNc_FcVAwYxZ_X8k3EA_staIIWyINjHmdeRROu2GZyk_4uzbS7RpraCHigUknIifUM8S4bmUAYpQAKyMIL9LsYzJuvkAH7eg_ZRTOorVAMqUXyO2rpBP4scFGzMvrN77ZwnSWrxXM8h2gwSS2i40JRwiV8ienEr-iun7v1EbrT9_f7Z5Pqei9x_eW-iVRBfzKkEc7CEDkLw573xFoLhxrg8TnNIUDA',
  },
  image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDy6fs-K4d9Eu8MhzK9PjzsFbSx3lqorPGLYkYOV0HhSbhVtTrjmJcBXwOaizCCimw5EeWwtrM5fRPPoZhyGtHhD2vJSRpQA0BH9q2d9Yg6TY216X818p7-dPdRCiBwMoNeMK8qtbY2Gq4Dl_XRLFqk8wlBDtshKsdrNSLgbkzdLzgGr3oDpHFteAISOcgjvYQivYWzts1ubA3S8CkFW1ts42Pr8E1J8BlqZ2lFCioqoQes31GjgLxEfg',
  slug: 'bi-quyet-xit-nuoc-hoa-luu-huong-suot-ngay',
};

export const MOCK_KNOWLEDGE_PILLARS: KnowledgePillar[] = [
  {
    id: 'PILLAR-01',
    categoryBadge: 'Kỹ thuật xịt',
    readTime: '6 phút đọc',
    highlightTag: '12h+ Sillage',
    title: 'Hướng dẫn xịt nước hoa lưu hương trên 12 tiếng không bị đau đầu',
    description: 'Tránh tình trạng ngạt mùi, mệt óc bằng cách điều tiết tỷ lệ cồn bốc hơi. Làm chủ vị trí điểm mạch, lớp khóa ẩm vô hình và nghệ thuật ghim hương bền vững trên sớ vải dệt.',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBjSlI-DiuPPDf4xVdV0LMB7zNAkbit21OUnU37I3IoldyNSSVGYwpOKOFUetEeUcy_pqpOAHMVFzb6BS8OonZxXQFiKZ52wMBHOgaMhxR7QHmBTGAqcWcUe2Y9pf2YBytDHJ88j8EKT86eE2JqnkxyXGU6nnoKR_vMZciwEn461Rv-Xvpo32c2JNq2jbxRV8tWvH_9wdJosw7UOv_TIx6C1sMsMfpCHaffJbCLiRP9_a7Fg_FIbB8f5g',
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
    description: 'Tại sao chai chiết 10ml hay bị chua nốt Top? Kiểm soát hiện tượng oxy hóa tự do, chọn nhiệt độ lưu kho tối ưu và bí quyết bọc ren teflon chuẩn phòng lab.',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCO4mfDiA0pTOOucAFSJBYyM_CVz6H7yRJ7QSA4QttGGQSV4kCEGSPH7i-BN5PHGaRci2NhOsDFEyrqHNqtM6jlEhVfOyIouUcn9xLgJ2uKP4kSA8sX7pcuKzzK_U_sNNVneeBfxAgAwfe0jX_CW3UtDPitRd0-j_hyDm_4ngTsgVRp7D1AV25jO9elubpcvRNM8X8jICi3-zrrs1nByBtu4CXKz54j--LHbjQcOCXYfzf7Hgc26H33PQ',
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
    description: 'Hai tượng đài phong cách gỗ quyến rũ bậc nhất lịch sử hiện đại. Ai là người chiến thắng về độ tỏa sillage, chiều sâu cảm xúc và khí chất người mặc?',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBFIfWSBz08FCONuipPkRxMl0l-rkfmpoQxuM-6YC7NLnuEYDjRz8AmEbR23VLc_CchzRahYZIHcdHxKShJZ5GyH4qXhJ7e6OuKhNzW0uhtxUF6uMxcWs1-UW0Zb_S7Vu_iP6Juro_roArcxIMOnkoSu0oT-R7GBAadZZRWrBvg8sZp1rZhafuuLOeRAHDySJijoqY1RM1v3ZndZ3btNDgKof5iX2wguyuPnAwHeFoZS3Ux3YFZi7hoGA',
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

export const MOCK_AUTH_FAKE_POINTS: AuthFakePoint[] = [
  {
    step: '01',
    title: 'Batch Code & Đáy Chai',
    description: 'Mã khắc laser sắc nét ở đáy chai phải trùng khớp hoàn toàn 100% với ký tự dập nổi trên vỏ hộp giấy. Không lem mực, không cạo sửa.',
    tip: 'Check được tại CheckFresh / Cosmetic',
  },
  {
    step: '02',
    title: 'Vòi Xịt & Ống Dẫn Hương',
    description: 'Vòi xịt chính hãng tạo ra làn sương mù cực mịn diện rộng (micro-mist). Ống dẫn hương trong suốt, mỏng manh như tơ, chạm sát đáy flacon.',
    tip: 'Hàng Fake ống đục to, phụt tia nước',
  },
  {
    step: '03',
    title: 'Nắp Nam Châm & Trọng Lượng',
    description: 'Với Roja, Chanel hay Dior Privee, nắp nam châm hít xoay tự động về đúng phương logo. Trọng lượng nắp kim loại cầm đầm tay, nguyên khối.',
    tip: 'Âm thanh hít thanh thoát, dứt khoát',
  },
  {
    step: '04',
    title: 'Màu Tinh Dầu & Bọt Khí',
    description: 'Lắc nhẹ chai: bọt khí của nước hoa chính hãng tan trong 10-12 giây. Tinh dầu cao cấp trong vắt, không vẩn đục hay cặn hóa chất hữu cơ.',
    tip: 'Độ chuyển tầng hương rõ nét sau 30p',
  },
];

export const MOCK_POPULAR_ARTICLES: PopularArticle[] = [
  {
    id: 'POP-01',
    category: 'trends-2025',
    categoryLabel: 'Xu Hướng 2025',
    readTime: '5 phút đọc',
    views: '4.8k lượt đọc',
    title: 'Giải mã 5 nốt hương thống trị xu hướng thế giới năm 2025: Khi Da Thuộc & Trà Đen Lên Ngôi',
    summary: 'Sự thoái trào của các tông mùi ngọt kẹo nhân tạo mở đường cho những sáng tạo mang phong vị thiền định, trà xông khói và da thuộc êm ái.',
    author: 'Trần Minh Đạt',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBeXyiMCpJYWbZLOeXVzVqQ18HpGAtCIssy-29C_j3XHsFh1arqQOax5QEYfRCCJDmIRhsWBztGchsWyi4yidX9NroVj024THK9BK70WeKQfMASqALhguvh23Obt1ElKApOOPn2R5SvWPoD0Av2oMhIDfyHjh25juQFPZfK5cgUXAVm2qD0dhiJ2OCHeJ56vEAnOS3uXHnyAvT3Md-kjz9umXwv8IN7NSCRIdeehjqQR3gbm5qbyG5neA',
    slug: 'giai-ma-5-not-huong-thong-tri-nam-2025',
  },
  {
    id: 'POP-02',
    category: 'guide-sillage',
    categoryLabel: 'Cẩm Nang Cơ Bản',
    readTime: '4 phút đọc',
    views: '6.2k lượt đọc',
    title: 'Sai lầm tai hại: Chà xát hai cổ tay sau khi xịt nước hoa làm đứt gãy phân tử hương như thế nào?',
    summary: 'Hành động vô thức này sinh nhiệt ma sát phá hủy hoàn toàn nốt hương đầu (Top notes) tinh tế của Cam Bergamot và các loại hoa trắng mong manh.',
    author: 'Thảo Quyên',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuD4IgkFLy0qbizyoXE6tBdPyHJ8WkJ14DvKCJzodnBIqOz5EorzpsiWWFziHM-0kTW-UQE644_tGCQoHjGWjPeJCC7WZS7y7rEo8OCrD770XAHStEuAVbB60DiUFo4DA7XOpxewH0SOjNs0sPAyjOe2YlQlTf0Q5LvsS73280sLqAeelEnfMKfdtigYpQwkWsT6teuTWkaNTWpSQr8rUZXyXN0cRrLOsZLclvOzJyNLpLMMEodDrxqNDw',
    slug: 'sai-lam-cha-xat-co-tay-khi-xit-nuoc-hoa',
  },
  {
    id: 'POP-03',
    category: 'review-battle',
    categoryLabel: 'Kiến Thức Niche',
    readTime: '7 phút đọc',
    views: '3.9k lượt đọc',
    title: 'EDC, EDT, EDP và Extrait de Parfum khác nhau thế nào: Định nghĩa đúng về nồng độ tinh dầu',
    summary: 'Không phải cứ nồng độ Extrait là sẽ tỏa xa cả căn phòng. Hiểu đúng bản chất của sillage (độ tỏa) và longevity (độ bám) để chọn chai nước hoa phù hợp môi trường công sở.',
    author: 'Hoàng Yến',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCczXqZC5_oENRRl4UyUdicA7v7qE6_rMRUakQT6uaoeSfwqgFRpiO1SszBFCmgW18wAosXkMkXc5sdLHS0Ih4pvi5BGA5rlKEqg0Djn3938uZLOCe19PxjNYilD2cNmWOpJaLtmtRCArU2SeUNm6kEiu4yvfzBVsONCzFLPE4fFwCVzhHxUwehQP6sSFzLEwXeueWhwYArsSMIGA-kjwGVUhpGlyYYhds7DqQFqMJb3Wv-VlmCmwHV5w',
    slug: 'edc-edt-edp-extrait-de-parfum-khac-nhau-the-nao',
  },
];

export const MOCK_RELATED_DECANTS: RelatedDecantProduct[] = [
  {
    id: 'DECANT-SANTAL33',
    name: 'Le Labo Santal 33',
    typeText: 'Chai chiết 10ml cao cấp',
    price: 790000,
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAfadS7J-zTj42gcpAqLAFjVfbiGiMS9OkPaqKOhjLHi5T6DVQMISkKOHLhvUxfoM386jtsoDixUXN6jJyCmSsIIhli1WSze1aw0IuRpEi3v8fQgePl6eRFQ5iPy965iUroZtwgPKqPZxPoUl79N-ZUn58YJ14Oi4djOsg6QpBYwfltWJoz6wL-gfzyA-jYOG6RYpGL886SjOExO3NzM5lFv0OWn08t3f0qVfO-KQDTq8Lr72UUxGh-cg',
    slug: 'le-labo-santal-33',
  },
  {
    id: 'DECANT-OUDWOOD',
    name: 'Tom Ford Oud Wood',
    typeText: 'Chai chiết 10ml cao cấp',
    price: 750000,
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCuPM56I_LlHNodAAX9AYm0KViipL3G9Y4YOeQllD24JTGiXoMRwYLMyX4mIwCrKDkM8IPwmshL9vraZa_tUxW9BIECfw-HeZ-psp1rv73txGYaoNJ4c-IC_vxQJTo8_t4XeQTqhuINhs5gB9TwTabLZBeozhAj3s7l8xk0Hlb_m0oNfTnPOPOkPCA8As88JncqIaFwv5-UJvCiJWCs_XqiKWYeK-UknQglSZQS0UdYK6CeL2gE7VTJZA',
    slug: 'tom-ford-oud-wood',
  },
  {
    id: 'DECANT-AVENTUS',
    name: 'Creed Aventus Millésime',
    typeText: 'Chai chiết 10ml cao cấp',
    price: 850000,
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBuc-2mOjIGWINPRIgkmPjcELNPmdhouwVvQPDqqvXL5RQHIx-R5P8It5uE7GNNnukH-oOoDoy6LWPQPqvz9-PAono4PYkhLoxaMYy2myw1pdMrQcmANJKNK9CZF-cfWcQJLc9Fu9u5-Fp06QH-uBw3yJUk_Zim7IxXS_3pOG0ei9Ata0DbEmT_UDOr--d6YhIxhigXLbeIFvZQN4eioFhIHRM0vaySCw4jme8PykSfWfPgMZ6xJ7cW4w',
    slug: 'creed-aventus',
  },
];
