/**
 * @file seed.ts
 * @description Script khởi tạo và import dữ liệu mẫu (Seeder) cho Authentic Haute Parfumerie.
 * Đổ dữ liệu vào 8 collections trong MongoDB:
 * 1. users
 * 2. brands
 * 3. perfumes
 * 4. inventories
 * 5. orders
 * 6. decant_logs
 * 7. vouchers
 * 8. articles
 *
 * Chạy lệnh: npm run db:seed
 */

import bcrypt from 'bcryptjs';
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
} from '../models';

import { MOCK_BRANDS } from '../../app/mock-data/brands.mock';
import { MOCK_PERFUMES } from '../../app/mock-data/perfumes.mock';
import { MOCK_ORDERS, MOCK_FLACON_INVENTORY } from '../../app/mock-data/orders.mock';
import { MOCK_PROMO_VOUCHERS } from '../../app/mock-data/promotions.mock';
import { MOCK_SPOTLIGHT_ARTICLE, MOCK_POPULAR_ARTICLES } from '../../app/mock-data/knowledge.mock';

async function seedDatabase(): Promise<void> {
  console.log('🚀 [Seed] Bắt đầu quy trình nạp dữ liệu mẫu vào MongoDB...');
  await connectDatabase();

  const defaultPasswordHash = await bcrypt.hash('Authentic@2026', 10);

  // 1. SEED USERS
  console.log('👤 [1/8] Seeding users...');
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
          fullName: 'Nguyễn Ngọc Trâm',
          phone: '0988 345 392',
          addressLine: 'Villa 18, Khu Đô Thị Sala, Phường An Lợi Đông',
          district: 'TP. Thủ Đức',
          city: 'TP. Hồ Chí Minh',
          isDefault: true,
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
          fullName: 'Lê Hoàng Yến',
          phone: '0912 348 899',
          addressLine: 'Tầng 8 Capital Tower, 109 Trần Hưng Đạo',
          district: 'Quận Hoàn Kiếm',
          city: 'Hà Nội',
          isDefault: true,
        },
      ],
    },
  ];

  for (const u of usersData) {
    await UserModel.findOneAndUpdate({ email: u.email }, u, {
      upsert: true,
      returnDocument: 'after',
      setDefaultsOnInsert: true,
    });
  }
  console.log(`✅ [1/8] Seeded ${usersData.length} users (Default password: Authentic@2026).`);

  // 2. SEED BRANDS
  console.log('🏛️ [2/8] Seeding brands...');
  for (const b of MOCK_BRANDS) {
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
  console.log(`✅ [2/8] Seeded ${MOCK_BRANDS.length} brands.`);

  // 3. SEED PERFUMES
  console.log('🌸 [3/8] Seeding perfumes & olfactory pyramid...');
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
        brand: p.brand,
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
  console.log(`✅ [3/8] Seeded ${MOCK_PERFUMES.length} perfumes.`);

  // 4. SEED INVENTORIES (FLACON-LEVEL INVENTORY)
  console.log('🧪 [4/8] Seeding flacon inventories (Chai gốc mở nắp, hao hụt 1.5%, ngưỡng 15ml)...');
  for (const inv of MOCK_FLACON_INVENTORY) {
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
        sealedFlacons: inv.sealedFlacons.map((f) => ({
          ...f,
          openedAt: f.openedAt ? new Date(f.openedAt) : undefined,
        })),
        sealedCount: inv.sealedCount,
        totalVolumeMl: inv.totalVolumeMl,
        minAlertMl: inv.minAlertMl || 15,
        isNearEmptyAlert: inv.isNearEmptyAlert || false,
        lastUpdated: new Date(inv.lastUpdated || Date.now()),
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
    );
  }
  console.log(`✅ [4/8] Seeded ${MOCK_FLACON_INVENTORY.length} flacon inventories.`);

  // 5. SEED ORDERS
  console.log('📦 [5/8] Seeding orders (Online & POS)...');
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
  console.log(`✅ [5/8] Seeded ${MOCK_ORDERS.length} orders.`);

  // 6. SEED DECANT LOGS
  console.log('📋 [6/8] Seeding decant logs (Lịch sử trừ kho phòng Lab)...');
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
  console.log(`✅ [6/8] Seeded ${sampleLogs.length} decant logs.`);

  // 7. SEED VOUCHERS
  console.log('🏷️ [7/8] Seeding vouchers...');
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
  console.log(`✅ [7/8] Seeded ${vouchersData.length} vouchers.`);

  // 8. SEED ARTICLES
  console.log('📰 [8/8] Seeding knowledge articles (Cẩm nang mùi hương)...');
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
  console.log(`✅ [8/8] Seeded ${articlesData.length} articles.`);

  console.log('🎉 [Seed] Hoàn tất nạp dữ liệu mẫu 100% vào database "Authentic"!');
  await disconnectDatabase();
}

seedDatabase().catch(async (err) => {
  console.error('❌ [Seed] Lỗi khi nạp dữ liệu mẫu:', err);
  await disconnectDatabase();
  process.exit(1);
});
