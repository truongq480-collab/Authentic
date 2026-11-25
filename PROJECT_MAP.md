# PROJECT_MAP — Authentic Haute Parfumerie
> **Chỉ mục nhanh cho AI & Kỹ sư (~900 tokens)**. Đọc file này đầu phiên thay vì quét toàn bộ cây thư mục.

## 1. Lệnh Chạy & Kiểm Chứng Chuẩn (Windows PowerShell)
- **Dev Frontend**: `npm run dev` (`http://localhost:4200`)
- **Backend API + SSR**: `npm run serve:ssr:Authentic` hoặc Express dev (`http://localhost:4000`, MongoDB `127.0.0.1:27017/Authentic`)
- **TypeScript Strict Check**: `npx tsc --noEmit -p tsconfig.app.json`
- **Build Production**: `npm run build`
- **Unit Tests (16 suites)**: `npm run test:api` *(tương đương `vitest run --pool=threads --maxWorkers=1` — không chạy song song với Headless Chrome)*
- **Kiểm soát Ngân sách Token/Dòng**: `npm run check:budget`

## 2. Bản Đồ Tuyến Đường → Component → API → ERD (Loại trừ POS)

### Client Storefront (`src/app/layouts/client-layout/`)
| Route | Feature Folder | Core APIs | Bảng ERD |
| :--- | :--- | :--- | :--- |
| `/` | `features/home/` | `/perfumes`, `/reviews?status=approved` | `product`, `volume`, `reviews` |
| `/products` | `features/products/product-list/` | `/perfumes`, `/brands` | `product`, `volume`, `brands` |
| `/products/:id` | `features/products/product-detail/` | `/perfumes/:id`, `/reviews/product/:id` | `product`, `product_fragrance`, `reviews` |
| `/brands` | `features/brands/brands-page/` | `/brands`, `/perfumes` | `brands` |
| `/knowledge` | `features/knowledge/knowledge-page/` | `/articles` | `news` |
| `/promotions` | `features/promotions/promotions-page/` | `/vouchers`, `/perfumes` | `vouchers`, `volume.sale_price` |
| `/cart` | `features/cart/cart-page/` | `/cart` *(JWT)*, `/vouchers` | `cart`, `vouchers` |
| `/cart/checkout` | `features/cart/checkout/` *(Container + 5 sub-components)* | `/orders` *(JWT)*, `/payment-methods`, `/shipping-addresses` *(JWT)* | `orders`, `order_details`, `payment_methods`, `shipping_address` |
| `/profile` | `features/profile/` *(tabs: overview, orders, addresses, wishlist, vouchers)* | `/auth/me`, `/orders`, `/shipping-addresses`, `/favorites` *(JWT)* | `user`, `shipping_address`, `favorites`, `orders`, `reviews` |
| `/order-tracking` | `features/orders/order-tracking/` | `/orders/track/:query` *(PII masked)* | `orders` |

### Admin Portal (`src/app/layouts/admin-layout/`, Guard: `adminGuard`)
| Route | Feature Folder | Core APIs | Bảng ERD |
| :--- | :--- | :--- | :--- |
| `/admin/login` | `features/admin/login/` | `POST /auth/login` *(Rate Limited)* | `user` |
| `/admin/dashboard` | `features/admin/dashboard/` | `/orders`, `/perfumes`, `/users`, `/reviews` | Tổng hợp ERD |
| `/admin/products` | `features/admin/products/` | `CRUD /perfumes` | `product`, `product_image`, `volume` |
| `/admin/categories-and-notes` | `features/admin/categories-and-notes/` | `CRUD /brands`, `/categories`, `/fragrances` | `brands`, `categories`, `fragrance` |
| `/admin/orders` | `features/admin/orders/` | `GET /orders`, `PATCH /orders/:id/status` | `orders`, `order_details` |
| `/admin/customers` | `features/admin/customers/` | `GET /users`, `POST /users/staff`, `PATCH /users/:id/status` | `user` |
| `/admin/vouchers` | `features/admin/vouchers/` | `CRUD /vouchers` | `vouchers` |
| `/admin/blog-cms` | `features/admin/blog-cms/` | `CRUD /articles` | `news` |
| `/admin/reviews` | `features/admin/reviews/` | `GET/PATCH/DELETE /reviews` | `reviews`, `review_image` |
| `/admin/settings` | `features/admin/settings/` | `CRUD /payment-methods`, `StoreConfigService` | `payment_methods` |

## 3. Lớp Dịch Vụ & Kiến Trúc Dùng Chung
- **Domain API Services (`src/app/core/services/api/`)**:
  - `product-api.service.ts` — Sản phẩm, biến thể dung tích, giá khuyến mãi
  - `catalog-api.service.ts` — Brands, Categories, Fragrances
  - `order-api.service.ts` — Tạo đơn, tra cứu, cập nhật trạng thái đơn hàng
  - `marketing-api.service.ts` — Vouchers, Articles, Reviews
  - `payment-method-api.service.ts` — Phương thức thanh toán động (ERD 3.1)
  - `api.service.ts` — Facade mỏng giữ tương thích ngược + Signals chia sẻ
- **Core State Services (`src/app/core/services/`)**: `auth.service.ts`, `cart.service.ts`, `wishlist.service.ts`, `store-config.service.ts`, `storage.service.ts`.
- **Shared Styles (`src/styles/`)**: `_variables.scss`, `_mixins.scss`, `_reset.scss`, `_typography.scss`, `_admin-primitives.scss`, `_client-primitives.scss`.
- **Shared Admin UI (`src/app/features/admin/shared/components/`)**: `admin-page-header/`, `admin-kpi-strip/`, `admin-modal-shell/`.
- **Backend (`src/server/`)**: Chia 5 lớp sạch (~96 dòng/file): `routes/` → `middlewares/` (`auth`, `validate`, `security`, `error`) → `validations/` (Zod) → `controllers/` → `services/` → `models/` (Mongoose).

## 4. Ngưỡng Kiểm Soát Kích Thước File (`npm run check:budget`)
- Component `.ts` ≤ 350 dòng | Template `.html` ≤ 300 dòng | Component `.scss` ≤ 400 dòng | Service `.ts` ≤ 300 dòng.
- Tài sản ảnh cục bộ nằm tại `public/images/` (tuyệt đối không dùng link tạm `lh3.googleusercontent.com/aida-public`).
