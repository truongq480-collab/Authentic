/**
 * @file seed.ts
 * @description Script khởi tạo và import dữ liệu mẫu (Comprehensive Seeder) cho Authentic Haute Parfumerie.
 * Đổ dữ liệu đồng bộ 100% vào đúng 8 collections trong MongoDB theo chuẩn thiết kế ERD:
 * 1. users (Kèm Sổ địa chỉ chuẩn Haute Parfumerie & Wishlist)
 * 2. brands (Đủ 11 nhà hương Haute Parfumerie thế giới)
 * 3. categories (5 danh mục phân loại sản phẩm thương mại)
 * 4. perfumes (9 dòng nước hoa Niche với Olfactory Pyramid chuẩn JSON, biến thể dung tích & tồn kho)
 * 5. orders (Đa kênh Online & POS kèm snapshot chi tiết đơn hàng)
 * 6. vouchers (Mã giảm giá và chính sách 100% Decant Offset)
 * 7. articles (Bài viết cẩm nang mùi hương Niche)
 * 8. reviews (Đánh giá của thượng khách kèm ảnh feedback thực tế)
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
  OrderModel,
  VoucherModel,
  ArticleModel,
  CategoryModel,
  ReviewModel,
} from '../models';

import { MOCK_BRANDS } from './data/brands.data';
import { MOCK_PERFUMES } from './data/perfumes.data';
import { MOCK_ORDERS } from './data/orders.data';
import { MOCK_PROMO_VOUCHERS } from './data/promotions.data';
import { MOCK_SPOTLIGHT_ARTICLE, MOCK_POPULAR_ARTICLES } from './data/knowledge.data';

async function seedDatabase(): Promise<void> {
  console.log('🚀 [Seed] Bắt đầu quy trình nạp dữ liệu chuẩn ERD (8 Collections) vào MongoDB...');
  await connectDatabase();

  const db = mongoose.connection.db;

  // 0. CLEANUP EXTRA COLLECTIONS NẾU CÓ ĐỂ LUÔN BẢO ĐẢM ĐÚNG 8 COLLECTIONS CHUẨN ERD
  if (db) {
    const toDrop = ['inventories', 'vials', 'coffrets', 'decant_logs', 'user'];
    for (const col of toDrop) {
      const existing = await db.listCollections({ name: col }).toArray();
      if (existing.length > 0) {
        await db.dropCollection(col);
        console.log(`🧹 [Cleanup] Đã dọn dẹp collection "${col}" để bám sát chuẩn 8 collections ERD.`);
      }
    }
  }

  // 1. SEED USERS
  console.log('👤 [1/8] Seeding users (Sổ địa chỉ & Wishlist)...');
  const defaultPasswordHash = await bcrypt.hash('Authentic@2026', 10);

  const usersData = [
    {
      id: 'USR-ADMIN-01',
      name: 'Quản Trị Viên Authentic',
      email: 'admin@authentic.vn',
      password: defaultPasswordHash,
      phone: '0901 888 999',
      role: 'ADMIN' as const,
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=300&auto=format&fit=crop',
      isVip: true,
      vipTier: 'DIAMOND' as const,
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
      role: 'CASHIER' as const,
      avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?q=80&w=300&auto=format&fit=crop',
      isVip: false,
      vipTier: 'STANDARD' as const,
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
      role: 'CUSTOMER' as const,
      avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=300&auto=format&fit=crop',
      isVip: true,
      vipTier: 'PLATINUM' as const,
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
          addressType: 'home' as const,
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
          addressType: 'office' as const,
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
          addressType: 'salon' as const,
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
      role: 'CUSTOMER' as const,
      avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?q=80&w=300&auto=format&fit=crop',
      isVip: true,
      vipTier: 'GOLD' as const,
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
          addressType: 'office' as const,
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
    await UserModel.findOneAndUpdate(
      { email: u.email },
      {
        ...u,
        updatedAt: new Date(),
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
    );
  }
  console.log(`✅ [1/8] Seeded ${usersData.length} users đầy đủ Sổ địa chỉ VIP & Wishlist.`);

  // 2. SEED BRANDS
  console.log('🏛️ [2/8] Seeding brands (Đầy đủ 11 nhà hương thế giới)...');
  const allBrands = [
    ...MOCK_BRANDS,
    {
      id: 'BRAND-XERJOFF',
      name: 'Xerjoff',
      slug: 'xerjoff',
      country: 'Ý (Torino)',
      foundedYear: 2003,
      description: 'Nhà chế tác nước hoa xa xỉ từ Ý kết hợp nghệ thuật thủ công tinh xảo, chai thủy tinh thạch anh và các nốt hương quý phái như 1861 Naxos, Erba Pura.',
      logoText: 'XERJOFF CASAMORATI',
      isFeatured: true,
      bannerImage: 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?q=80&w=1200&auto=format&fit=crop',
    },
    {
      id: 'BRAND-BYREDO',
      name: 'Byredo',
      slug: 'byredo',
      country: 'Thụy Điển (Stockholm)',
      foundedYear: 2006,
      description: 'Phong cách tối giản Bắc Âu đương đại của Ben Gorham, tôn vinh ký ức và cảm xúc nguyên bản qua các tác phẩm mùi hương kinh điển Blanche, Gypsy Water.',
      logoText: 'BYREDO PARFUMS',
      isFeatured: false,
      bannerImage: 'https://images.unsplash.com/photo-1547887537-6158d64c35b3?q=80&w=1200&auto=format&fit=crop',
    },
    {
      id: 'BRAND-DIPTYQUE',
      name: 'Diptyque',
      slug: 'diptyque',
      country: 'Pháp (Paris)',
      foundedYear: 1961,
      description: 'Biểu tượng nghệ thuật mùi hương tại đại lộ 34 Saint-Germain, Paris với nét vẽ oval đặc trưng và dòng hương gỗ kinh điển Tam Dao, Philosykos.',
      logoText: 'DIPTYQUE 34 PARIS',
      isFeatured: false,
      bannerImage: 'https://images.unsplash.com/photo-1523293182086-7651a899d37f?q=80&w=1200&auto=format&fit=crop',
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
        logo: b.logoText || b.name,
        banner: b.bannerImage,
        isActive: true,
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
    );
  }
  console.log(`✅ [2/8] Seeded ${allBrands.length} brands (Khớp 100% với danh mục nước hoa).`);

  // 3. SEED CATEGORIES
  console.log('📂 [3/8] Seeding commercial categories...');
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
  console.log(`✅ [3/8] Seeded ${categoriesData.length} categories.`);

  // 4. SEED PERFUMES (KÈM VARIANT STOCK CHUẨN ERD BẢNG 2.5)
  console.log('🌸 [4/8] Seeding perfumes & olfactory pyramid (kèm tồn kho biến thể)...');
  for (const p of MOCK_PERFUMES) {
    const scentNotes = {
      topNotes: p.scentNotes?.top || [],
      heartNotes: p.scentNotes?.middle || [],
      baseNotes: p.scentNotes?.base || [],
    };

    // Chuẩn hóa biến thể kèm tồn kho (ERD Bảng 2.5: volume)
    const enrichedVariants = (p.variants || []).map((v) => ({
      ...v,
      stock: v.stock !== undefined ? v.stock : v.isDecant ? 50 : 15,
      sku: v.sku || `${p.id}-${v.volumeMl}ML`,
      isActive: true,
    }));

    await PerfumeModel.findOneAndUpdate(
      { id: p.id },
      {
        id: p.id,
        name: p.name,
        slug: p.slug,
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
        variants: enrichedVariants,
        rating: p.rating,
        reviewCount: p.reviewCount,
        isFeatured: p.isFeatured,
        isActive: p.isActive,
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
    );
  }
  console.log(`✅ [4/8] Seeded ${MOCK_PERFUMES.length} perfumes kèm tồn kho biến thể dung tích.`);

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

  // 6. SEED VOUCHERS
  console.log('🏷️ [6/8] Seeding vouchers...');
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
  console.log(`✅ [6/8] Seeded ${vouchersData.length} vouchers.`);

  // 7. SEED ARTICLES
  console.log('📰 [7/8] Seeding knowledge articles (Cẩm nang mùi hương)...');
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
  console.log(`✅ [7/8] Seeded ${articlesData.length} articles.`);

  // 8. SEED VERIFIED REVIEWS
  console.log('⭐ [8/8] Seeding verified customer reviews with photos...');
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
  console.log(`✅ [8/8] Seeded ${reviewsData.length} verified reviews.`);

  console.log('🎉 [Seed] ĐÃ HOÀN TẤT NẠP 100% DỮ LIỆU ĐỒNG BỘ VÀO 8 COLLECTIONS DATABASE "Authentic"!');
  await disconnectDatabase();
}

seedDatabase().catch(async (err) => {
  console.error('❌ [Seed] Lỗi khi nạp dữ liệu mẫu:', err);
  await disconnectDatabase();
  process.exit(1);
});
