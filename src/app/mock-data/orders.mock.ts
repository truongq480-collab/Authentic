/**
 * @file orders.mock.ts
 * @description Kho dữ liệu giả lập cho Đơn hàng Online, Hóa đơn quầy POS,
 * Đơn tạm treo (Hold Orders), Tồn kho vật lý Flacon và Trạm San Chiết.
 */

import { EmptyVialInventory, ProductFlaconInventory } from '../core/models/inventory.model';
import { Order } from '../core/models/order.model';
import { HoldOrder } from '../core/models/pos.model';
import { MOCK_PERFUMES } from './perfumes.mock';

/**
 * Danh sách Đơn hàng giả lập đa kênh (Online & POS)
 */
export const MOCK_ORDERS: Order[] = [
  {
    id: 'HD-POS-20261014-001',
    orderChannel: 'POS',
    status: 'COMPLETED',
    customer: {
      name: 'Khách vãng lai tại quầy',
      phone: '0901234567',
    },
    items: [
      {
        itemId: 'ITEM-POS-001-1',
        productId: 'PROD-MFK-BR540-EXT',
        productName: 'Baccarat Rouge 540 Extrait de Parfum',
        brand: 'Maison Francis Kurkdjian',
        concentration: 'Extrait',
        volumeMl: 10,
        isDecant: true,
        quantity: 1,
        unitPrice: 1720000,
        totalPrice: 1720000,
        sourceFlaconId: 'FLACON-BR540-001 (#1)',
        sourceBatchCode: '23241A',
        volumeToExtractPerUnitMl: 10,
        totalVolumeToExtractMl: 10,
        requiredVialType: 'Vỏ vi hạt mạ vàng Gold 10ml',
        isExtracted: true,
        extractedAt: '2026-10-14T10:15:00Z',
        technicianName: 'Trần Văn Long (KTV)',
      },
      {
        itemId: 'ITEM-POS-001-2',
        productId: 'PROD-LELABO-S33',
        productName: 'Santal 33 Eau de Parfum',
        brand: 'Le Labo',
        concentration: 'EDP',
        volumeMl: 5,
        isDecant: true,
        quantity: 1,
        unitPrice: 570000,
        totalPrice: 570000,
        sourceFlaconId: 'FLACON-S33-001 (#1)',
        sourceBatchCode: 'L2209',
        volumeToExtractPerUnitMl: 5,
        totalVolumeToExtractMl: 5,
        requiredVialType: 'Vỏ chiết rỗng Travel 5ml + Tem QR',
        isExtracted: true,
        extractedAt: '2026-10-14T10:18:00Z',
        technicianName: 'Trần Văn Long (KTV)',
      },
    ],
    subtotal: 2290000,
    discountAmount: 100000, // Chiết khấu ưu đãi khai trương 100k
    shippingFee: 0,
    finalTotal: 2190000,
    paymentMethod: 'CASH',
    paymentStatus: 'PAID',
    cashierName: 'Nguyễn Thu Ngân (POS 01)',
    receiptPrintedAt: '2026-10-14T10:20:00Z',
    receiptPrintCount: 1,
    createdAt: '2026-10-14T10:12:00Z',
    updatedAt: '2026-10-14T10:20:00Z',
  },
  {
    id: 'ORD-ONL-20261014-042',
    orderChannel: 'ONLINE',
    status: 'PENDING_DECANT', // Đang chờ kỹ thuật viên tiếp nhận chiết
    customer: {
      name: 'Đặng Tuấn Anh',
      phone: '0988776655',
      email: 'tuananh.dang@gmail.com',
      shippingAddress: 'Tòa nhà Landmark 81, 720A Điện Biên Phủ, Phường 22',
      district: 'Bình Thạnh',
      city: 'Hồ Chí Minh',
      customerNote: 'Vui lòng gói kỹ vào hộp quà Discover Set và dán tem niêm phong cẩn thận',
    },
    items: [
      {
        itemId: 'ITEM-ONL-042-1',
        productId: 'PROD-KILIAN-ANGELS-SHARE',
        productName: "Angels' Share Eau de Parfum",
        brand: 'Kilian Paris',
        concentration: 'EDP',
        volumeMl: 10,
        isDecant: true,
        quantity: 1,
        unitPrice: 1490000,
        totalPrice: 1490000,
        sourceFlaconId: 'FLACON-ANGELS-001 (#1)',
        sourceBatchCode: 'A1934',
        volumeToExtractPerUnitMl: 10,
        totalVolumeToExtractMl: 10,
        requiredVialType: 'Vỏ vi hạt mạ vàng Gold 10ml',
        isExtracted: false,
      },
      {
        itemId: 'ITEM-ONL-042-2',
        productId: 'PROD-TF-OUDWOOD',
        productName: 'Oud Wood Eau de Parfum',
        brand: 'Tom Ford',
        concentration: 'EDP',
        volumeMl: 2,
        isDecant: true,
        quantity: 2,
        unitPrice: 170000,
        totalPrice: 340000,
        sourceFlaconId: 'FLACON-OUDWOOD-001 (#1)',
        sourceBatchCode: 'B428',
        volumeToExtractPerUnitMl: 2,
        totalVolumeToExtractMl: 4,
        requiredVialType: 'Ống Sample Borosilicate 2ml',
        isExtracted: false,
      },
    ],
    subtotal: 1830000,
    discountAmount: 0,
    shippingFee: 30000,
    finalTotal: 1860000,
    paymentMethod: 'VIETQR',
    paymentStatus: 'PAID',
    receiptPrintCount: 0,
    createdAt: '2026-10-14T11:45:00Z',
    updatedAt: '2026-10-14T11:45:00Z',
  },
  {
    id: 'ORD-ONL-20261014-039',
    orderChannel: 'ONLINE',
    status: 'DECANTING', // Kỹ thuật viên đang rút tinh dầu tại xưởng
    customer: {
      name: 'Lê Hoàng Yến',
      phone: '0912348899',
      email: 'hoangyen.le@outlook.com',
      shippingAddress: 'Phố Lý Thường Kiệt, Hàng Bài',
      district: 'Hoàn Kiếm',
      city: 'Hà Nội',
    },
    items: [
      {
        itemId: 'ITEM-ONL-039-1',
        productId: 'PROD-CREED-AVENTUS',
        productName: 'Aventus Eau de Parfum',
        brand: 'Creed',
        concentration: 'EDP',
        volumeMl: 10,
        isDecant: true,
        quantity: 1,
        unitPrice: 1140000,
        totalPrice: 1140000,
        sourceFlaconId: 'FLACON-AVENTUS-001 (#1)',
        sourceBatchCode: 'C2140',
        volumeToExtractPerUnitMl: 10,
        totalVolumeToExtractMl: 10,
        requiredVialType: 'Vỏ vi hạt mạ bạc kim loại 10ml',
        isExtracted: false,
        technicianName: 'Trần Văn Long (KTV)',
      },
    ],
    subtotal: 1140000,
    discountAmount: 0,
    shippingFee: 30000,
    finalTotal: 1170000,
    paymentMethod: 'COD',
    paymentStatus: 'UNPAID',
    receiptPrintCount: 0,
    createdAt: '2026-10-14T10:50:00Z',
    updatedAt: '2026-10-14T11:15:00Z',
    trackingNumber: 'GRAB-AUT-20261014-9921',
    carrierName: 'Giao Hàng Hỏa Tốc Bảo Ôn 2H (Thùng Giữ Lạnh 20°C)',
    shippingMethod: 'express_2h',
    estimatedDelivery: 'Hôm nay trước 15:30 (Giao hỏa tốc 120 phút)',
    timelineStep: 2,
    packageWeightGrams: 395,
    packageSpec: 'Chai Borosilicate vô trùng, Hộp sơn mài lót nhung, Túi gel giữ lạnh bảo ôn & Niêm phong sáp đỏ',
    vatInvoice: {
      companyName: 'CÔNG TY TNHH TRUYỀN THÔNG & ĐẦU TƯ YẾN LÊ',
      taxCode: '0109887766',
      companyAddress: 'Tầng 8 Tòa nhà Capital Tower, 109 Trần Hưng Đạo, P. Cửa Nam, Q. Hoàn Kiếm, Hà Nội',
      invoiceEmail: 'hoangyen.le@outlook.com',
    },
    giftPackaging: {
      boxType: 'bespoke_lacquer',
      boxName: 'Hộp Sơn Mài Thủ Công Khắc Laser & Dát Kim Authentic',
      boxFee: 0,
      hasWaxSeal: true,
      hasHandwrittenCard: true,
      cardOccasion: 'ANNIVERSARY',
      cardRecipientName: 'Hoàng Yến',
      cardSenderName: 'Minh Trí',
      cardMessage: 'Chúc em mãi luôn rạng rỡ, kiêu sa và ngát hương như tình yêu đôi ta!',
      cardCalligraphyStyle: 'royal_gold',
    },
  },
];

/**
 * Tồn kho cấp độ Chai Gốc Vật Lý (Flacon-Level)
 * Mô phỏng chính xác Chai #1 đang mở nắp, các chai nguyên seal dự phòng,
 * và trường hợp dung tích < 15ml để kích hoạt cờ cảnh báo cận đáy!
 */
export const MOCK_FLACON_INVENTORY: ProductFlaconInventory[] = [
  {
    productId: 'PROD-MFK-BR540-EXT',
    productName: 'Baccarat Rouge 540 Extrait de Parfum',
    brand: 'Maison Francis Kurkdjian',
    activeFlacon: {
      flaconId: 'FLACON-BR540-001',
      bottleNumber: 1,
      batchCode: '23241A',
      originalCapacityMl: 70,
      currentJuiceMl: 38, // Đang chiết dở còn 38ml
      status: 'OPEN',
      openedAt: '2026-10-01T08:00:00Z',
      note: 'Chai chiết chính tại quầy POS, chất lượng tinh dầu hoàn hảo.',
    },
    sealedFlacons: [
      {
        flaconId: 'FLACON-BR540-002',
        bottleNumber: 2,
        batchCode: '24012B',
        originalCapacityMl: 70,
        currentJuiceMl: 70,
        status: 'SEALED',
      },
      {
        flaconId: 'FLACON-BR540-003',
        bottleNumber: 3,
        batchCode: '24012B',
        originalCapacityMl: 70,
        currentJuiceMl: 70,
        status: 'SEALED',
      },
    ],
    sealedCount: 2,
    totalVolumeMl: 178, // 38 + 70 + 70
    minAlertMl: 15,
    isNearEmptyAlert: false, // 38ml > 15ml -> Không cảnh báo
    lastUpdated: '2026-10-14T10:15:00Z',
  },
  {
    productId: 'PROD-LELABO-S33',
    productName: 'Santal 33 Eau de Parfum',
    brand: 'Le Labo',
    activeFlacon: {
      flaconId: 'FLACON-S33-001',
      bottleNumber: 1,
      batchCode: 'L2209',
      originalCapacityMl: 100,
      currentJuiceMl: 11, // CÒN 11ML -> DƯỚI 15ML -> KÍCH HOẠT CẢNH BÁO CẬN ĐÁY!
      status: 'OPEN',
      openedAt: '2026-09-20T08:00:00Z',
      note: 'Lượng tinh dầu sắp hết, chuẩn bị khui chai #2.',
    },
    sealedFlacons: [
      {
        flaconId: 'FLACON-S33-002',
        bottleNumber: 2,
        batchCode: 'L2315',
        originalCapacityMl: 100,
        currentJuiceMl: 100,
        status: 'SEALED',
      },
    ],
    sealedCount: 1,
    totalVolumeMl: 111,
    minAlertMl: 15,
    isNearEmptyAlert: true, // CẢNH BÁO: Lượng ml < 15ml!
    lastUpdated: '2026-10-14T10:18:00Z',
  },
  {
    productId: 'PROD-TF-OUDWOOD',
    productName: 'Oud Wood Eau de Parfum',
    brand: 'Tom Ford',
    activeFlacon: {
      flaconId: 'FLACON-OUDWOOD-001',
      bottleNumber: 1,
      batchCode: 'B428',
      originalCapacityMl: 100,
      currentJuiceMl: 62,
      status: 'OPEN',
      openedAt: '2026-10-05T09:00:00Z',
    },
    sealedFlacons: [
      {
        flaconId: 'FLACON-OUDWOOD-002',
        bottleNumber: 2,
        batchCode: 'B490',
        originalCapacityMl: 100,
        currentJuiceMl: 100,
        status: 'SEALED',
      },
    ],
    sealedCount: 1,
    totalVolumeMl: 162,
    minAlertMl: 15,
    isNearEmptyAlert: false,
    lastUpdated: '2026-10-14T09:30:00Z',
  },
  {
    productId: 'PROD-KILIAN-ANGELS-SHARE',
    productName: "Angels' Share Eau de Parfum",
    brand: 'Kilian Paris',
    activeFlacon: {
      flaconId: 'FLACON-ANGELS-001',
      bottleNumber: 1,
      batchCode: 'A1934',
      originalCapacityMl: 50,
      currentJuiceMl: 26,
      status: 'OPEN',
      openedAt: '2026-10-08T14:00:00Z',
    },
    sealedFlacons: [
      {
        flaconId: 'FLACON-ANGELS-002',
        bottleNumber: 2,
        batchCode: 'A2011',
        originalCapacityMl: 50,
        currentJuiceMl: 50,
        status: 'SEALED',
      },
    ],
    sealedCount: 1,
    totalVolumeMl: 76,
    minAlertMl: 15,
    isNearEmptyAlert: false,
    lastUpdated: '2026-10-14T08:00:00Z',
  },
];

/**
 * Tồn kho vỏ chai chiết rỗng theo kích cỡ trong xưởng
 */
export const MOCK_EMPTY_VIAL_INVENTORY: EmptyVialInventory[] = [
  {
    vialSizeMl: 2,
    label: 'Ống Sample Thủy Tinh Borosilicate 2ml (Nắp bấm kim loại)',
    quantity: 145,
    minThreshold: 30,
    costPrice: 15000,
    isLowStockAlert: false,
  },
  {
    vialSizeMl: 5,
    label: 'Vỏ chiết rỗng Travel Size 5ml (Kèm tem laser QR)',
    quantity: 88,
    minThreshold: 20,
    costPrice: 25000,
    isLowStockAlert: false,
  },
  {
    vialSizeMl: 10,
    label: 'Vỏ chai Signature 10ml vòi vi hạt mạ vàng 18K/bạc',
    quantity: 260,
    minThreshold: 50,
    costPrice: 35000,
    isLowStockAlert: false,
  },
  {
    vialSizeMl: 20,
    label: 'Vỏ chai chiết dung tích lớn 20ml',
    quantity: 42,
    minThreshold: 15,
    costPrice: 50000,
    isLowStockAlert: false,
  },
];

/**
 * Danh sách đơn hàng tạm treo sẵn trên máy POS (Hold Orders) để kiểm thử
 */
export const MOCK_HOLD_ORDERS: HoldOrder[] = [
  {
    id: 'HOLD-001',
    customerLabel: 'Anh Hoàng áo vest đen - Khách thử hương bàn 1',
    items: [
      {
        cartItemId: 'HOLD-ITEM-1',
        product: MOCK_PERFUMES[0], // BR540
        selectedVariant: MOCK_PERFUMES[0].variants.find((v) => v.volumeMl === 10)!,
        quantity: 1,
        unitPrice: 1720000,
        totalPrice: 1720000,
      },
    ],
    subtotal: 1720000,
    savedAt: '2026-10-14T14:10:00Z',
    note: 'Khách đang chọn thêm 1 chai tặng bạn gái',
  },
  {
    id: 'HOLD-002',
    customerLabel: 'Chị Mai đi rút tiền mặt ATM',
    items: [
      {
        cartItemId: 'HOLD-ITEM-2',
        product: MOCK_PERFUMES[4], // Angels' Share
        selectedVariant: MOCK_PERFUMES[4].variants.find((v) => v.volumeMl === 5)!,
        quantity: 1,
        unitPrice: 770000,
        totalPrice: 770000,
      },
      {
        cartItemId: 'HOLD-ITEM-3',
        product: MOCK_PERFUMES[1], // Santal 33
        selectedVariant: MOCK_PERFUMES[1].variants.find((v) => v.volumeMl === 2)!,
        quantity: 1,
        unitPrice: 160000,
        totalPrice: 160000,
      },
    ],
    subtotal: 930000,
    savedAt: '2026-10-14T14:25:00Z',
    note: 'Khách hẹn quay lại sau 15 phút',
  },
];
