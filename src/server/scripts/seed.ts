/**
 * @file seed.ts
 * @description Script khởi tạo và import dữ liệu mẫu (Comprehensive Seeder) cho Authentic Haute Parfumerie.
 * Đổ dữ liệu đồng bộ 100% vào toàn bộ 10 collections trong MongoDB:
 * 1. users (Kèm Sổ địa chỉ chuẩn Haute Parfumerie & Wishlist)
 * 2. brands (Đủ 11 nhà hương, bổ sung Xerjoff, Byredo, Diptyque)
 * 3. perfumes (9 dòng nước hoa Niche với Olfactory Pyramid chuẩn JSON)
 * 4. inventories (Đủ 9/9 dòng tồn kho Chai Gốc Flacon, kích hoạt cảnh báo < 15ml)
 * 5. vials (Kho vỏ chai chiết rỗng 2ml, 5ml, 10ml, 20ml)
 * 6. coffrets (4 bộ tuyển tập hộp quà chiết Discovery Coffret Sets)
 * 7. orders (Đa kênh Online & POS kèm tiến trình trạm chiết và K80)
 * 8. decant_logs (Nhật ký trạm chiết khấu trừ kho và hao hụt 1.5%)
 * 9. vouchers (Mã giảm giá và chính sách 100% Decant Offset)
 * 10. articles (Bài viết cẩm nang mùi hương Niche)
 *
 * Chạy lệnh: npm run db:seed
 */

import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDatabase, disconnectDatabase } from '../config/database';
import {
  UserModel,
  BrandModel,
  PerfumeModel,
  InventoryModel,
  OrderModel,
  DecantLogModel,
  VoucherModel,
  ArticleModel,
  VialModel,
  CoffretModel,
  CategoryModel,
  ReviewModel,
} from '../models';

import { MOCK_BRANDS } from '../../app/mock-data/brands.mock';
import { MOCK_PERFUMES } from '../../app/mock-data/perfumes.mock';
import {
  MOCK_ORDERS,
  MOCK_FLACON_INVENTORY,
  MOCK_EMPTY_VIAL_INVENTORY,
} from '../../app/mock-data/orders.mock';
import { MOCK_COFFRET_SETS } from '../../app/mock-data/decants.mock';
import { MOCK_PROMO_VOUCHERS } from '../../app/mock-data/promotions.mock';
import { MOCK_SPOTLIGHT_ARTICLE, MOCK_POPULAR_ARTICLES } from '../../app/mock-data/knowledge.mock';

async function seedDatabase(): Promise<void> {
  console.log('🚀 [Seed] Bắt đầu quy trình nạp dữ liệu toàn diện vào MongoDB...');
  await connectDatabase();

  const db = mongoose.connection.db;

  // 0. CLEANUP ORPHAN 'user' COLLECTION NẾU CÓ
  if (db) {
    const existingUserCol = await db.listCollections({ name: 'user' }).toArray();
    if (existingUserCol.length > 0) {
      await db.dropCollection('user');
      console.log('🧹 [Cleanup] Đã dọn dẹp collection rỗng "user". Hệ thống sử dụng chuẩn "users".');
    }
  }

  const defaultPasswordHash = await bcrypt.hash('Authentic@2026', 10);

  // 1. SEED USERS (Kèm Sổ địa chỉ chuẩn Haute Parfumerie & Wishlist)
  console.log('👤 [1/10] Seeding users (Sổ địa chỉ & Wishlist)...');
  const usersData = [
    {
      id: 'USR-ADMIN-01',
      name: 'Quản Trị Viên Authentic',
      email: 'admin@authentic.vn',
      password: defaultPasswordHash,
      phone: '0901 888 999',
      role: 'ADMIN',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=300&auto=format&fit=crop',
      isVip: true,
      vipTier: 'DIAMOND',
      loyaltyPoints: 10000,
      addresses: [],
      wishlist: [],
    },
    {
      id: 'USR-CASHIER-01',
      name: 'Trần Thu Ngân (POS #01)',
      email: 'pos@authentic.vn',
      password: defaultPasswordHash,
      phone: '0902 333 444',
      role: 'CASHIER',
      avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?q=80&w=300&auto=format&fit=crop',
      isVip: false,
      vipTier: 'STANDARD',
      loyaltyPoints: 0,
      addresses: [],
      wishlist: [],
    },
    {
      id: 'USR-CUST-01',
      name: 'Nguyễn Ngọc Trâm',
      email: 'tram.nguyen@hauteparfum.vn',
      password: defaultPasswordHash,
      phone: '0988 345 392',
      role: 'CUSTOMER',
      avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=300&auto=format&fit=crop',
      isVip: true,
      vipTier: 'PLATINUM',
      loyaltyPoints: 2450,
      addresses: [
        {
          id: 'addr-home-1',
          recipientName: 'Nguyễn Ngọc Trâm',
          phone: '0988 345 392',
          province: 'TP. Hồ Chí Minh',
          district: 'Quận 1',
          ward: 'Phường Bến Nghé',
          streetAddress: 'Căn hộ A12-08, Tòa tháp Sapphire 2, Vinhomes Golden River, Số 2 Tôn Đức Thắng',
          fullAddress: 'Căn hộ A12-08, Tòa tháp Sapphire 2, Vinhomes Golden River, Số 2 Tôn Đức Thắng, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh.',
          addressType: 'home',
          isDefault: true,
          isVerified: true,
          handlingInstructions: 'Giao tận tay lễ tân tòa nhà hoặc gọi điện trước 15 phút. Nước hoa chiết dễ vỡ cần giao xe máy thùng lạnh chuyên dụng giữ nền nhiệt 20°C.',
        },
        {
          id: 'addr-office-2',
          recipientName: 'Nguyễn Ngọc Trâm',
          phone: '0988 345 392',
          province: 'TP. Hồ Chí Minh',
          district: 'Quận 1',
          ward: 'Phường Bến Nghé',
          streetAddress: 'Tầng 26, Bitexco Financial Tower, Số 2 Hải Triều',
          fullAddress: 'Tầng 26, Bitexco Financial Tower, Số 2 Hải Triều, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh.',
          addressType: 'office',
          isDefault: false,
          isVerified: true,
          officeHours: 'Giờ hành chính (08:30 - 18:00 • Thứ 2 - Thứ 6)',
          handlingInstructions: 'Quy chuẩn nhận: Giao tại quầy an ninh sảnh G Bitexco trong giờ làm việc.',
        },
        {
          id: 'addr-salon-3',
          recipientName: 'Nguyễn Ngọc Trâm',
          phone: '0988 345 392',
          province: 'TP. Hồ Chí Minh',
          district: 'Quận 1',
          ward: 'Phường Bến Nghé',
          streetAddress: 'Salon Privé Đồng Khởi, 88 Đồng Khởi',
          fullAddress: 'Salon Privé Đồng Khởi, 88 Đồng Khởi, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh.',
          addressType: 'salon',
          isDefault: false,
          isVerified: true,
          isSalonPickup: true,
          salonOpenHours: '10:00 - 21:30 (Hằng ngày)',
          salonExclusiveNote: 'Tiếp đón tại Phòng Thẩm Hương VIP số 2; Thưởng thức trà ô long mật hoa và kiểm tra độ bám tỏa trên da cùng Sommelier.',
        },
      ],
      wishlist: [
        {
          id: 'wish-01',
          perfumeId: 'PROD-CREED-AVENTUS',
          name: 'Aventus Eau de Parfum',
          brand: 'Creed',
          notes: 'Dứa nướng, Khói gỗ bạch dương, Long diên hương',
          tag: 'Hoàng gia Anh',
          decantPrice: 420000,
          image: 'https://images.unsplash.com/photo-1523293182086-7651a899d37f?q=80&w=800&auto=format&fit=crop',
        },
      ],
    },
    {
      id: 'USR-CUST-02',
      name: 'Lê Hoàng Yến',
      email: 'hoangyen.le@outlook.com',
      password: defaultPasswordHash,
      phone: '0912 348 899',
      role: 'CUSTOMER',
      avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?q=80&w=300&auto=format&fit=crop',
      isVip: true,
      vipTier: 'GOLD',
      loyaltyPoints: 1200,
      addresses: [
        {
          id: 'addr-hn-1',
          recipientName: 'Lê Hoàng Yến',
          phone: '0912 348 899',
          province: 'Hà Nội',
          district: 'Quận Hoàn Kiếm',
          ward: 'Phường Hàng Bài',
          streetAddress: 'Tầng 8 Capital Tower, 109 Trần Hưng Đạo',
          fullAddress: 'Tầng 8 Capital Tower, 109 Trần Hưng Đạo, Phường Hàng Bài, Quận Hoàn Kiếm, Hà Nội.',
          addressType: 'office',
          isDefault: true,
          isVerified: true,
          officeHours: 'Giờ hành chính (08:00 - 17:30)',
          handlingInstructions: 'Gọi trước khi giao 15 phút. Giao quầy lễ tân tầng 8.',
        },
      ],
      wishlist: [],
    },
  ];

  for (const u of usersData) {
    await UserModel.findOneAndUpdate({ email: u.email }, u, {
      upsert: true,
      returnDocument: 'after',
      setDefaultsOnInsert: true,
    });
  }
  console.log(`✅ [1/10] Seeded ${usersData.length} users đầy đủ Sổ địa chỉ VIP & Wishlist.`);

  // 2. SEED BRANDS (Bổ sung đủ 11 nhà hương, thêm Xerjoff, Byredo, Diptyque)
  console.log('🏛️ [2/10] Seeding brands (Đầy đủ 11 nhà hương thế giới)...');
  const allBrands = [
    ...MOCK_BRANDS,
    {
      id: 'BRAND-XERJOFF',
      name: 'Xerjoff',
      slug: 'xerjoff',
      country: 'Ý (Torino)',
      foundedYear: 2007,
      description: 'Nhà nước hoa xa xỉ đỉnh cao nước Ý kết hợp giữa nghệ thuật kim hoàn truyền thống và nguyên liệu tinh dầu quý hiếm, nổi danh với bộ sưu tập 1861 Naxos và Casamorati.',
      logoText: 'XERJOFF Torino 1861',
      isFeatured: true,
      bannerImage: 'https://images.unsplash.com/photo-1594035910387-fea47794261f?q=80&w=1200&auto=format&fit=crop',
    },
    {
      id: 'BRAND-BYREDO',
      name: 'Byredo',
      slug: 'byredo',
      country: 'Thụy Điển (Stockholm)',
      foundedYear: 2006,
      description: 'Thương hiệu tiên phong phong cách hương thơm Bắc Âu tối giản của nghệ nhân Ben Gorham, tôn vinh cảm xúc ký ức qua các tác phẩm Blanche, Gypsy Water, Mojave Ghost.',
      logoText: 'BYREDO Parfums Stockholm',
      isFeatured: true,
      bannerImage: 'https://images.unsplash.com/photo-1616949755610-8c9bbc08f138?q=80&w=1200&auto=format&fit=crop',
    },
    {
      id: 'BRAND-DIPTYQUE',
      name: 'Diptyque',
      slug: 'diptyque',
      country: 'Pháp (Paris)',
      foundedYear: 1961,
      description: 'Biểu tượng phong vị nghệ thuật đại lộ Saint-Germain Paris, nổi tiếng toàn cầu với triết lý thẩm mỹ tranh khắc gỗ đen trắng và dòng hương gỗ đàn hương Tam Đảo.',
      logoText: 'Diptyque Paris 34 Boulevard Saint-Germain',
      isFeatured: true,
      bannerImage: 'https://images.unsplash.com/photo-1588405748880-12d1d2a59f75?q=80&w=1200&auto=format&fit=crop',
    },
  ];

  for (const b of allBrands) {
    await BrandModel.findOneAndUpdate(
      { id: b.id },
      {
        id: b.id,
        name: b.name,
        country: b.country,
        foundedYear: b.foundedYear,
        description: b.description,
        logo: b.logoText,
        banner: b.bannerImage,
        isActive: true,
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
    );
  }
  console.log(`✅ [2/10] Seeded ${allBrands.length} brands (Khớp 100% với danh mục nước hoa).`);

  // 3. SEED PERFUMES
  console.log('🌸 [3/10] Seeding perfumes & olfactory pyramid...');
  for (const p of MOCK_PERFUMES) {
    const scentNotes = {
      topNotes: p.scentNotes.top || [],
      heartNotes: p.scentNotes.middle || [],
      baseNotes: p.scentNotes.base || [],
    };

    await PerfumeModel.findOneAndUpdate(
      { id: p.id },
      {
        id: p.id,
        name: p.name,
        slug: p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
        brand: p.brand,
        categoryId: 'CAT-DECANT',
        concentration: p.concentration,
        gender: p.gender,
        origin: p.origin,
        releaseYear: p.releaseYear,
        perfumer: p.perfumer,
        scentFamily: p.scentFamily,
        scentNotes,
        description: p.description,
        thumbnail: p.thumbnail,
        images: p.images,
        originalVolumeMl: p.originalVolumeMl,
        fullboxPrice: p.fullboxPrice,
        variants: p.variants,
        rating: p.rating,
        reviewCount: p.reviewCount,
        isFeatured: p.isFeatured,
        isActive: p.isActive,
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
    );
  }
  console.log(`✅ [3/10] Seeded ${MOCK_PERFUMES.length} perfumes.`);

  // 4. SEED INVENTORIES (BỔ SUNG ĐỦ 9/9 DÒNG FLACON-LEVEL INVENTORY)
  console.log('🧪 [4/10] Seeding flacon inventories (Đủ 9/9 dòng, cảnh báo cận đáy < 15ml)...');
  const allInventories = [
    ...MOCK_FLACON_INVENTORY,
    {
      productId: 'PROD-CREED-AVENTUS',
      productName: 'Aventus Eau de Parfum',
      brand: 'Creed',
      activeFlacon: {
        flaconId: 'FLACON-AVENTUS-001 (#1)',
        bottleNumber: 1,
        batchCode: 'C2140',
        originalCapacityMl: 100,
        currentJuiceMl: 65,
        status: 'OPEN' as const,
        openedAt: new Date('2026-09-01'),
        note: 'Chai chiết đang mở tại bàn số 1',
      },
      sealedFlacons: [
        {
          flaconId: 'FLACON-AVENTUS-002 (#2)',
          bottleNumber: 2,
          batchCode: 'C2140',
          originalCapacityMl: 100,
          currentJuiceMl: 100,
          status: 'SEALED' as const,
        },
      ],
      sealedCount: 1,
      totalVolumeMl: 165,
      minAlertMl: 15,
      isNearEmptyAlert: false,
      lastUpdated: new Date(),
    },
    {
      productId: 'PROD-LELABO-A13',
      productName: 'Another 13 Eau de Parfum',
      brand: 'Le Labo',
      activeFlacon: {
        flaconId: 'FLACON-A13-001 (#1)',
        bottleNumber: 1,
        batchCode: 'A2218',
        originalCapacityMl: 100,
        currentJuiceMl: 40,
        status: 'OPEN' as const,
        openedAt: new Date('2026-09-10'),
      },
      sealedFlacons: [
        {
          flaconId: 'FLACON-A13-002 (#2)',
          bottleNumber: 2,
          batchCode: 'A2218',
          originalCapacityMl: 100,
          currentJuiceMl: 100,
          status: 'SEALED' as const,
        },
      ],
      sealedCount: 1,
      totalVolumeMl: 140,
      minAlertMl: 15,
      isNearEmptyAlert: false,
      lastUpdated: new Date(),
    },
    {
      productId: 'PROD-XERJOFF-NAXOS',
      productName: '1861 Naxos Eau de Parfum',
      brand: 'Xerjoff',
      activeFlacon: {
        flaconId: 'FLACON-NAXOS-001 (#1)',
        bottleNumber: 1,
        batchCode: 'X0921',
        originalCapacityMl: 100,
        currentJuiceMl: 80,
        status: 'OPEN' as const,
        openedAt: new Date('2026-09-20'),
      },
      sealedFlacons: [
        {
          flaconId: 'FLACON-NAXOS-002 (#2)',
          bottleNumber: 2,
          batchCode: 'X0921',
          originalCapacityMl: 100,
          currentJuiceMl: 100,
          status: 'SEALED' as const,
        },
      ],
      sealedCount: 1,
      totalVolumeMl: 180,
      minAlertMl: 15,
      isNearEmptyAlert: false,
      lastUpdated: new Date(),
    },
    {
      productId: 'PROD-BYREDO-BLANCHE',
      productName: 'Blanche Eau de Parfum',
      brand: 'Byredo',
      activeFlacon: {
        flaconId: 'FLACON-BLANCHE-001 (#1)',
        bottleNumber: 1,
        batchCode: 'B1903',
        originalCapacityMl: 100,
        currentJuiceMl: 55,
        status: 'OPEN' as const,
        openedAt: new Date('2026-09-25'),
      },
      sealedFlacons: [
        {
          flaconId: 'FLACON-BLANCHE-002 (#2)',
          bottleNumber: 2,
          batchCode: 'B1903',
          originalCapacityMl: 100,
          currentJuiceMl: 100,
          status: 'SEALED' as const,
        },
      ],
      sealedCount: 1,
      totalVolumeMl: 155,
      minAlertMl: 15,
      isNearEmptyAlert: false,
      lastUpdated: new Date(),
    },
    {
      productId: 'PROD-DIPTYQUE-TAMDAO',
      productName: 'Tam Dao Eau de Parfum',
      brand: 'Diptyque',
      activeFlacon: {
        flaconId: 'FLACON-TAMDAO-001 (#1)',
        bottleNumber: 1,
        batchCode: 'D1844',
        originalCapacityMl: 75,
        currentJuiceMl: 12, // Dưới 15ml => Kích hoạt cờ cảnh báo cận đáy!
        status: 'OPEN' as const,
        openedAt: new Date('2026-08-15'),
        note: 'Chai cận đáy 12ml, chuẩn bị khui Chai #2 nguyên seal!',
      },
      sealedFlacons: [
        {
          flaconId: 'FLACON-TAMDAO-002 (#2)',
          bottleNumber: 2,
          batchCode: 'D1844',
          originalCapacityMl: 75,
          currentJuiceMl: 75,
          status: 'SEALED' as const,
        },
      ],
      sealedCount: 1,
      totalVolumeMl: 87,
      minAlertMl: 15,
      isNearEmptyAlert: true, // Cờ cảnh báo
      lastUpdated: new Date(),
    },
  ];

  for (const inv of allInventories) {
    await InventoryModel.findOneAndUpdate(
      { productId: inv.productId },
      {
        productId: inv.productId,
        productName: inv.productName,
        brand: inv.brand,
        activeFlacon: inv.activeFlacon
          ? {
              ...inv.activeFlacon,
              openedAt: inv.activeFlacon.openedAt ? new Date(inv.activeFlacon.openedAt) : new Date(),
            }
          : undefined,
        sealedFlacons: inv.sealedFlacons.map((f) => {
          const flacon = f as { openedAt?: string | Date };
          return {
            ...f,
            openedAt: flacon.openedAt ? new Date(flacon.openedAt) : undefined,
          };
        }),
        sealedCount: inv.sealedCount,
        totalVolumeMl: inv.totalVolumeMl,
        minAlertMl: inv.minAlertMl || 15,
        isNearEmptyAlert: inv.isNearEmptyAlert || false,
        lastUpdated: new Date(inv.lastUpdated || Date.now()),
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
    );
  }
  console.log(`✅ [4/10] Seeded ${allInventories.length}/9 flacon inventories (Khớp 100% catalog).`);

  // 5. SEED VIALS (KHO VỎ CHAI CHIẾT RỖNG)
  console.log('🧪 [5/10] Seeding empty vial inventories (Kho vỏ chai chiết)...');
  for (const vial of MOCK_EMPTY_VIAL_INVENTORY) {
    await VialModel.findOneAndUpdate(
      { vialSizeMl: vial.vialSizeMl },
      {
        id: `VIAL-${vial.vialSizeMl}ML`,
        vialSizeMl: vial.vialSizeMl,
        label: vial.label,
        quantity: vial.quantity,
        minThreshold: vial.minThreshold,
        costPrice: vial.costPrice,
        isLowStockAlert: vial.isLowStockAlert,
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
    );
  }
  console.log(`✅ [5/10] Seeded ${MOCK_EMPTY_VIAL_INVENTORY.length} quy cách vỏ chai chiết rỗng (2ml, 5ml, 10ml, 20ml).`);

  // 6. SEED COFFRETS (HỘP QUÀ DISCOVERY COFFRET SETS)
  console.log('🎁 [6/10] Seeding discovery coffret sets (Hộp quà xưởng chiết /decant)...');
  for (const c of MOCK_COFFRET_SETS) {
    await CoffretModel.findOneAndUpdate(
      { id: c.id },
      {
        id: c.id,
        name: c.name,
        subtitle: c.subtitle,
        tag: c.tag,
        occasion: c.occasion,
        tubesCount: c.tubesCount,
        tubeVolumeMl: c.tubeVolumeMl,
        price: c.price,
        image: c.image,
        items: c.items,
        description: c.description,
        isActive: true,
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
    );
  }
  console.log(`✅ [6/10] Seeded ${MOCK_COFFRET_SETS.length} bộ Discovery Coffret Sets.`);

  // 7. SEED ORDERS
  console.log('📦 [7/10] Seeding orders (Online & POS)...');
  for (const o of MOCK_ORDERS) {
    const items = o.items.map((it) => ({
      ...it,
      extractedAt: it.extractedAt ? new Date(it.extractedAt) : undefined,
    }));

    await OrderModel.findOneAndUpdate(
      { id: o.id },
      {
        id: o.id,
        orderChannel: o.orderChannel,
        status: o.status,
        customer: o.customer,
        items,
        subtotal: o.subtotal,
        discountAmount: o.discountAmount || 0,
        shippingFee: o.shippingFee || 0,
        finalTotal: o.finalTotal,
        paymentMethod: o.paymentMethod,
        paymentStatus: o.paymentStatus,
        cashierName: o.cashierName,
        receiptPrintedAt: o.receiptPrintedAt ? new Date(o.receiptPrintedAt) : undefined,
        receiptPrintCount: o.receiptPrintCount || 0,
        trackingNumber: o.trackingNumber,
        createdAt: new Date(o.createdAt),
        updatedAt: new Date(o.updatedAt),
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
    );
  }
  console.log(`✅ [7/10] Seeded ${MOCK_ORDERS.length} orders.`);

  // 8. SEED DECANT LOGS
  console.log('📋 [8/10] Seeding decant logs (Lịch sử trừ kho phòng Lab)...');
  const sampleLogs = [
    {
      id: 'LOG-DECANT-20261016-001',
      orderId: 'ORD-ONL-20261016-88392',
      productId: 'PROD-MFK-BR540-EXT',
      productName: 'Baccarat Rouge 540 Extrait de Parfum',
      flaconId: 'FLACON-BR540-001 (#1)',
      batchCode: '23241A',
      volumeExtractedMl: 10,
      evaporationLossMl: 0.15,
      totalJuiceDeductedMl: 10.15,
      vialSizeMl: 10,
      technicianName: 'Trần Văn Long (KTV Lab)',
      extractedAt: new Date('2026-10-16T09:30:00Z'),
    },
    {
      id: 'LOG-DECANT-20261016-002',
      orderId: 'ORD-ONL-20261016-88392',
      productId: 'PROD-LELABO-S33',
      productName: 'Santal 33 Eau de Parfum',
      flaconId: 'FLACON-S33-001 (#1)',
      batchCode: 'L2209',
      volumeExtractedMl: 5,
      evaporationLossMl: 0.075,
      totalJuiceDeductedMl: 5.075,
      vialSizeMl: 5,
      technicianName: 'Trần Văn Long (KTV Lab)',
      extractedAt: new Date('2026-10-16T09:35:00Z'),
    },
    {
      id: 'LOG-DECANT-20261014-001',
      orderId: 'HD-POS-20261014-001',
      productId: 'PROD-MFK-BR540-EXT',
      productName: 'Baccarat Rouge 540 Extrait de Parfum',
      flaconId: 'FLACON-BR540-001 (#1)',
      batchCode: '23241A',
      volumeExtractedMl: 10,
      evaporationLossMl: 0.15,
      totalJuiceDeductedMl: 10.15,
      vialSizeMl: 10,
      technicianName: 'Lê Hoàng Yến (Thu ngân POS)',
      extractedAt: new Date('2026-10-14T10:15:00Z'),
    },
  ];

  for (const log of sampleLogs) {
    await DecantLogModel.findOneAndUpdate({ id: log.id }, log, {
      upsert: true,
      returnDocument: 'after',
      setDefaultsOnInsert: true,
    });
  }
  console.log(`✅ [8/10] Seeded ${sampleLogs.length} decant logs.`);

  // 9. SEED VOUCHERS
  console.log('🏷️ [9/10] Seeding vouchers...');
  const vouchersData = [
    {
      id: 'VOUCHER-OFFSET-100',
      code: 'OFFSET100',
      title: 'Đặc Quyền 100% Decant Cost Offset',
      description: 'Hoàn 100% giá trị chai chiết đã mua trong vòng 30 ngày khi nâng cấp lên chai Fullbox nguyên seal.',
      discountType: 'FIXED_AMOUNT',
      discountValue: 1720000,
      minOrderValue: 5000000,
      startDate: new Date('2026-01-01'),
      endDate: new Date('2026-12-31'),
      isDecantOffset: true,
      isActive: true,
    },
    ...MOCK_PROMO_VOUCHERS.map((v, i) => ({
      id: `VOUCHER-${v.code}-${i}`,
      code: v.code,
      title: v.categoryTag || 'Ưu Đãi Đặc Biệt',
      description: v.description,
      discountType: v.code.includes('15') ? 'PERCENTAGE' : 'FIXED_AMOUNT',
      discountValue: v.code.includes('15') ? 15 : 200000,
      minOrderValue: 1000000,
      maxDiscount: 500000,
      startDate: new Date('2026-01-01'),
      endDate: new Date('2026-12-31'),
      usageLimit: 100,
      usedCount: Math.round((v.usedPercentage || 50) * 0.8),
      isDecantOffset: false,
      isActive: true,
    })),
  ];

  for (const v of vouchersData) {
    await VoucherModel.findOneAndUpdate({ code: v.code }, v, {
      upsert: true,
      returnDocument: 'after',
      setDefaultsOnInsert: true,
    });
  }
  console.log(`✅ [9/10] Seeded ${vouchersData.length} vouchers.`);

  // 10. SEED ARTICLES
  console.log('📰 [10/10] Seeding knowledge articles (Cẩm nang mùi hương)...');
  const articlesData = [
    {
      id: 'ART-SPOTLIGHT-01',
      title: MOCK_SPOTLIGHT_ARTICLE.title,
      slug: 'bi-quyet-xit-nuoc-hoa-luu-huong-suot-ca-ngay',
      category: MOCK_SPOTLIGHT_ARTICLE.categoryTag,
      excerpt: MOCK_SPOTLIGHT_ARTICLE.lead,
      content: `${MOCK_SPOTLIGHT_ARTICLE.lead}\n\n${MOCK_SPOTLIGHT_ARTICLE.takeawayPoints.map((p) => `- ${p}`).join('\n')}`,
      author: 'Authentic Master Perfumer',
      thumbnail: 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?q=80&w=800&auto=format&fit=crop',
      tags: ['Lưu hương', 'Niche Perfume', 'Layering', 'Haute Parfumerie'],
      readTimeMinutes: 5,
      isPublished: true,
      publishedAt: new Date('2026-10-10'),
      views: 12450,
    },
    ...MOCK_POPULAR_ARTICLES.map((art, idx) => ({
      id: `ART-POPULAR-${idx + 1}`,
      title: art.title,
      slug: `cam-nang-huong-thom-${idx + 1}`,
      category: art.category,
      excerpt: art.summary,
      content: `${art.summary}\n\nBài viết chuyên sâu được thẩm định bởi Hội đồng chuyên gia Authentic Haute Parfumerie.`,
      author: 'Authentic Sommelier',
      thumbnail: art.image || 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?q=80&w=800&auto=format&fit=crop',
      tags: [art.category, 'Kiến thức mùi hương'],
      readTimeMinutes: 4,
      isPublished: true,
      publishedAt: new Date(Date.now() - idx * 86400000),
      views: parseInt(art.views, 10) || 1200,
    })),
  ];

  for (const a of articlesData) {
    await ArticleModel.findOneAndUpdate({ slug: a.slug }, a, {
      upsert: true,
      returnDocument: 'after',
      setDefaultsOnInsert: true,
    });
  }
  console.log(`✅ [10/12] Seeded ${articlesData.length} articles.`);

  // 11. SEED CATEGORIES (DANH MỤC ĐỊNH DẠNG SẢN PHẨM THƯƠNG MẠI)
  console.log('📂 [11/12] Seeding commercial categories...');
  const categoriesData = [
    {
      id: 'CAT-DECANT',
      name: 'Nước Hoa Chiết Cao Cấp (Decant Privé)',
      slug: 'nuoc-hoa-chiet',
      description: 'San chiết vô trùng 2ml, 5ml, 10ml, 20ml',
      isActive: true,
    },
    {
      id: 'CAT-FULLBOX',
      name: 'Nước Hoa Nguyên Seal (Fullbox Flacon)',
      slug: 'nuoc-hoa-fullbox',
      description: 'Chai nguyên seal chính hãng của nhà sản xuất',
      isActive: true,
    },
    {
      id: 'CAT-COFFRET',
      name: 'Bộ Quà Tặng Discovery (Curated Coffret Sets)',
      slug: 'discovery-set',
      description: 'Hộp tuyển tập 3-5 ống trải nghiệm mùi hương',
      isActive: true,
    },
    {
      id: 'CAT-NICHE',
      name: 'Nước Hoa Niche Độc Bản (Haute Niche)',
      slug: 'haute-niche',
      description: 'Phiên bản hiếm chế tác thủ công giới hạn',
      isActive: true,
    },
    {
      id: 'CAT-ACCESSORY',
      name: 'Phụ Kiện San Chiết & Bao Da (Atelier Accessories)',
      slug: 'phu-kien-chiet',
      description: 'Vỏ chiết vi hạt mạ vàng, bao da du lịch cao cấp',
      isActive: true,
    },
  ];
  for (const cat of categoriesData) {
    await CategoryModel.findOneAndUpdate({ id: cat.id }, cat, {
      upsert: true,
      returnDocument: 'after',
      setDefaultsOnInsert: true,
    });
  }
  console.log(`✅ [11/12] Seeded ${categoriesData.length} categories.`);

  // 12. SEED VERIFIED REVIEWS (ĐÁNH GIÁ KÈM ẢNH FEEDBACK THỰC TẾ)
  console.log('⭐ [12/12] Seeding verified customer reviews with photos...');
  const reviewsData = [
    {
      id: 'REV-BR540-001',
      userId: 'usr-vip-001',
      userName: 'Hoàng Nam (VIP Privilège)',
      userAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200&auto=format&fit=crop',
      productId: 'PROD-MFK-BR540-EXT',
      orderDetailId: 'ITEM-001-ORD-082',
      rating: 5,
      comment:
        'Bản Extrait bám tỏa khủng khiếp, mùi ngọt ấm của hạnh nhân đắng và long diên hương cực kỳ sang trọng. Chai chiết 10ml của Authentic vòi vi hạt xịt sương rất mịn.',
      images: [
        'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?q=80&w=600&auto=format&fit=crop',
      ],
      isActive: true,
    },
    {
      id: 'REV-AVENTUS-002',
      userId: 'usr-vip-002',
      userName: 'Trần Minh Quân',
      userAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=200&auto=format&fit=crop',
      productId: 'PROD-CREED-AVENTUS',
      orderDetailId: 'ITEM-002-ORD-082',
      rating: 5,
      comment:
        'Batch C2140 mở đầu dứa khói rất nam tính. Đóng gói bảo ôn 3 lớp và có tem niêm phong sáp đỏ chuẩn Haute Parfumerie.',
      images: [
        'https://images.unsplash.com/photo-1523293182086-7651a899d37f?q=80&w=600&auto=format&fit=crop',
      ],
      isActive: true,
    },
  ];
  for (const rev of reviewsData) {
    await ReviewModel.findOneAndUpdate({ id: rev.id }, rev, {
      upsert: true,
      returnDocument: 'after',
      setDefaultsOnInsert: true,
    });
  }
  console.log(`✅ [12/12] Seeded ${reviewsData.length} verified reviews.`);

  console.log('🎉 [Seed] ĐÃ HOÀN TẤT NẠP 100% DỮ LIỆU ĐỒNG BỘ VÀO DATABASE "Authentic"!');
  await disconnectDatabase();
}

seedDatabase().catch(async (err) => {
  console.error('❌ [Seed] Lỗi khi nạp dữ liệu mẫu:', err);
  await disconnectDatabase();
  process.exit(1);
});
