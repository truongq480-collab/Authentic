/**
 * @file index.ts
 * @description Central API Router cho Authentic Haute Parfumerie (/api/v1).
 * Quản lý 8 tài nguyên cốt lõi theo chuẩn ERD:
 * /perfumes (products), /brands, /categories, /orders, /reviews, /articles, /vouchers.
 */

import { Router } from 'express';
import mongoose from 'mongoose';
import { perfumeRouter } from './perfume.routes';
import { brandRouter } from './brand.routes';
import { orderRouter } from './order.routes';
import { categoryRouter } from './category.routes';
import { fragranceGroupRouter } from './fragrance-group.routes';
import { fragranceRouter } from './fragrance.routes';
import { reviewRouter } from './review.routes';
import { articleRouter } from './article.routes';
import { voucherRouter } from './voucher.routes';
import { paymentMethodRouter } from './payment-method.routes';
import { cartRouter } from './cart.routes';
import { favoriteRouter } from './favorite.routes';
import { shippingAddressRouter } from './shipping-address.routes';
import { authRouter } from './auth.routes';
import { userRouter } from './user.routes';
import { bannerRouter } from './banner.routes';
import { resolveMediaUrlsDeep } from '../utils/media.util';

const router = Router();

// Tự động ghép APP_BASE_URL (VD: http://localhost:4200) vào mọi đường dẫn /images/... trong phản hồi JSON của API
router.use((_req, res, next) => {
  const originalJson = res.json.bind(res);
  res.json = ((body: unknown) => originalJson(resolveMediaUrlsDeep(body))) as typeof res.json;
  next();
});

// Health check endpoint
router.get('/health', (_req, res) => {
  const isDbConnected = mongoose.connection.readyState === 1;
  res.status(200).json({
    success: true,
    data: {
      status: 'healthy',
      service: 'Authentic Haute Parfumerie API',
      version: 'v1.0.0',
      database: isDbConnected ? 'connected' : 'disconnected',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
    },
  });
});

// Resource Routers - 8 Core Entities (Chuẩn ERD)
router.use('/perfumes', perfumeRouter);
router.use('/products', perfumeRouter); // Alias cho /perfumes
router.use('/brands', brandRouter);
router.use('/orders', orderRouter);
router.use('/categories', categoryRouter);
router.use('/fragrance-groups', fragranceGroupRouter);
router.use('/fragrances', fragranceRouter);
router.use('/reviews', reviewRouter);
router.use('/articles', articleRouter);
router.use('/news', articleRouter); // Alias chuẩn ERD Bảng 4.1 `news`
router.use('/vouchers', voucherRouter);
router.use('/payment-methods', paymentMethodRouter);
router.use('/cart', cartRouter);
router.use('/favorites', favoriteRouter);
router.use('/shipping-addresses', shippingAddressRouter);
router.use('/auth', authRouter);
router.use('/users', userRouter);
router.use('/banners', bannerRouter);

export const apiV1Router = router;
