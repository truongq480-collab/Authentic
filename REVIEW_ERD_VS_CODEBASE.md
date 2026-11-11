# BÁO CÁO REVIEW ĐỐI SOÁT KIẾN TRÚC: SƠ ĐỒ ERD (18 BẢNG) VS CODEBASE THỰC TẾ

> **Tài liệu tham chiếu gốc (BẮT BUỘC TUÂN THỦ):** [Mô tả cấu trúc cơ sở dữ liệu ERD - 17 bảng.md](file:///c:/Authentic/Mô%20tả%20cấu%20trúc%20cơ%20sở%20dữ%20liệu%20ERD%20-%2017%20bảng.md)  
> **Người thực hiện:** Chuyên gia Đánh giá Kiến trúc (Angular Architect) & Chuyên gia Bảo mật Hệ thống  
> **Thời gian cập nhật:** 09/11/2026  
> **Quy chuẩn ghi nhận:** Đã lưu vào [AGENTS.md](file:///c:/Authentic/AGENTS.md) (Mục 6) và [backend-standards.md](file:///c:/Authentic/.agents/rules/backend-standards.md) (Mục 5)  

---

## 1. QUY CHUẨN BẮT BUỘC TỐI CAO ĐƯỢC THIẾT LẬP

Theo chỉ đạo dứt khoát của Chủ sở hữu dự án:
1. **Bám sát cấu trúc của ERD là một sự BẮT BUỘC TUYỆT ĐỐI**: Mọi cấu trúc dữ liệu, trường thông tin, API endpoints và logic xử lý đều phải rà soát đối chiếu với tài liệu `Mô tả cấu trúc cơ sở dữ liệu ERD - 17 bảng.md`.
2. **Bắt buộc đăng nhập khi thanh toán trên Website**:
   - Khóa ngoại `orders.user_id` / `orders.userId` là **bắt buộc (`NOT NULL`)**.
   - Khách hàng trên Web bắt buộc phải đăng nhập/đăng ký tài khoản thì mới được tiến hành thanh toán và tạo đơn. Hệ thống sẽ chặn luồng Checkout và bật Auth Modal nếu người dùng chưa đăng nhập.
3. **Chuẩn hóa phương thức thanh toán động (Lựa chọn B)**:
   - Triển khai đầy đủ Collection `payment_methods` (Bảng 3.1 ERD) và API quản trị để Admin bật/tắt cổng thanh toán theo thời gian thực.

---

## 2. MA TRẬN ĐỐI SOÁT 18 BẢNG ERD VS CODEBASE HIỆN TẠI

| STT | Bảng trong ERD (RDBMS) | Hiện trạng trong Codebase (MongoDB) | Trạng thái kiến trúc | Hướng giải quyết theo chuẩn BẮT BUỘC ERD |
| :---: | :--- | :--- | :---: | :--- |
| **1** | `user` | Collection `users` ([`user.model.ts`](file:///c:/Authentic/src/server/models/user.model.ts)) | ⚠️ Khác biệt nhẹ | Giữ vai trò tài khoản cốt lõi. Khách hàng bắt buộc có record trong bảng này mới được đặt hàng. |
| **2** | `shipping_address` | Nhúng vào `users.addresses[]` | 🟢 Gom nhóm chuẩn | Lưu danh sách địa chỉ nhận hàng của User. Tự động điền khi thanh toán. |
| **3** | `favorites` | Nhúng vào `users.wishlist[]` | ⚠️ Cần đồng bộ API | Xây dựng API đồng bộ `user.wishlist` lên Database khi khách bấm yêu thích. |
| **4** | `cart` | **Chưa có trên Database** | 🔴 **Cần tạo theo ERD** | Xây dựng Collection `cart` (hoặc đồng bộ `user.cart`) để lưu giỏ hàng server-side theo `user_id`. |
| **5** | `brands` | Collection `brands` ([`brand.model.ts`](file:///c:/Authentic/src/server/models/brand.model.ts)) | 🟢 Khớp chuẩn | Quản lý 11 nhà hương Haute Parfumerie đối tác. |
| **6** | `categories` | Collection `categories` ([`category.model.ts`](file:///c:/Authentic/src/server/models/category.model.ts)) | 🟢 Khớp chuẩn | Danh mục phân loại sản phẩm. |
| **7** | `product` | Collection `perfumes` ([`perfume.model.ts`](file:///c:/Authentic/src/server/models/perfume.model.ts)) | ⚠️ Cần bổ sung | Bổ sung `brandId` liên kết với `brands.id`. |
| **8** | `product_image` | Nhúng vào `perfumes.images[]` | 🟢 Gom nhóm chuẩn | Lưu thumbnail và danh sách ảnh chi tiết của sản phẩm. |
| **9** | `volume` | Nhúng vào `perfumes.variants[]` | 🟢 Gom nhóm chuẩn | Biến thể dung tích 10ml, 50ml, 100ml kèm giá, tồn kho và SKU. |
| **10** | `fragrance` | Nhúng vào `perfumes.scentNotes` | 🟢 Tối ưu NoSQL | Giữ kim tự tháp 3 tầng hương Olfactory Pyramid trong Perfume. |
| **11** | `product_fragrance` | Nhúng vào `perfumes.scentNotes` | 🟢 Tối ưu NoSQL | Liên kết 3 tầng hương đầu, giữa, cuối trực tiếp trong sản phẩm. |
| **12** | `payment_methods` | **Cần tạo mới theo ERD** | 🔴 **Lựa chọn B (Duyệt)** | Tạo Collection `payment_methods` + API CRUD/Toggle cho Admin + API lấy danh sách active cho Checkout. |
| **13** | `vouchers` | Collection `vouchers` ([`voucher.model.ts`](file:///c:/Authentic/src/server/models/voucher.model.ts)) | 🟢 Khớp chuẩn | Quản lý mã giảm giá, giới hạn ngân sách và lượt dùng. |
| **14** | `orders` | Collection `orders` ([`order.model.ts`](file:///c:/Authentic/src/server/models/order.model.ts)) | 🔴 **Cần chuẩn hóa** | **BẮT BUỘC `userId` (NOT NULL)** khi đặt hàng qua Web. Bổ sung `voucherId` / `voucherCode` và `paymentMethodId`. |
| **15** | `order_details` | Nhúng vào `orders.items[]` | 🟢 Gom nhóm chuẩn | Lưu snapshot giá mua, dung tích, tên sản phẩm và ảnh tại thời điểm đặt. |
| **16** | `reviews` | Collection `reviews` ([`review.model.ts`](file:///c:/Authentic/src/server/models/review.model.ts)) | 🟢 Khớp chuẩn | Verified Purchase: chỉ user đã mua dòng đơn completed mới được đánh giá. |
| **17** | `review_image` | Nhúng vào `reviews.images[]` | 🟢 Gom nhóm chuẩn | Ảnh thực tế khách đính kèm khi feedback. |
| **18** | `news` | Collection `articles` ([`article.model.ts`](file:///c:/Authentic/src/server/models/article.model.ts)) | 🟢 Khớp chuẩn | Bài viết cẩm nang mùi hương (Blog CMS). |

---

## 3. KẾ HOẠCH HÀNH ĐỘNG TRIỂN KHAI THEO CHUẨN BẮT BUỘC ERD

### Giai đoạn 1: Bắt Buộc Đăng Nhập Khi Thanh Toán (Mandatory Authenticated Checkout) - [x] HOÀN TẤT
- [x] **1.1. Backend Guard & Model (`order.model.ts` & `order.service.ts`)**:
  - Đặt `userId` là trường bắt buộc trong `OrderSchema` cho kênh `ONLINE`:
    ```typescript
    userId: { type: String, required: true, index: true }
    ```
  - Trong `createOrder`: Chặn triệt để và trả về HTTP `401 Unauthorized` nếu request từ Web không có `userId` hợp lệ. Đã có unit test tự động xác thực.
- [x] **1.2. Frontend Checkout Guard (`checkout.component.ts`, `cart-page.component.ts`, `auth.guard.ts`)**:
  - `authGuard` bảo vệ toàn diện `/checkout` và `/cart/checkout`, tự động điều hướng an toàn kèm query param `returnUrl` và mở Auth Modal.
  - Tự động nạp thông tin hồ sơ và sổ địa chỉ `user.addresses` ngay khi khách đăng nhập thành công qua Angular `effect()`.

### Giai đoạn 2: Chuẩn Hóa Collection `payment_methods` (Lựa chọn B) - [x] HOÀN TẤT
- [x] **2.1. Backend Model (`src/server/models/payment-method.model.ts`)**:
  - Tạo Schema `PaymentMethod`: `id`, `code`, `name`, `description`, `icon`, `isActive`, `displayOrder`, `instructions`.
- [x] **2.2. Seed Data & Defaults**:
  - Tự động khởi tạo 6 phương thức thanh toán chuẩn Haute Parfumerie: `VIETQR`, `COD`, `MOMO`, `VNPAY`, `CARD`, `CASH`.
- [x] **2.3. RESTful API (`payment-method.routes.ts`)**:
  - `GET /api/v1/payment-methods`: Trả về các phương thức đang hoạt động (`isActive: true`) cho trang Checkout.
  - `GET /api/v1/payment-methods/:id`: Lấy chi tiết phương thức.
  - `POST /api/v1/payment-methods`: Admin cấu hình thêm phương thức thanh toán.
  - `PATCH /api/v1/payment-methods/:id`: Admin cập nhật phương thức thanh toán.
  - `PATCH /api/v1/payment-methods/:id/toggle`: Admin bật/tắt phương thức.
- [x] **2.4. Frontend Checkout Integration**:
  - `apiService.fetchPaymentMethods()` tải danh sách phương thức thanh toán động từ server.
  - `CheckoutComponent` render danh sách cổng thanh toán động bám sát cấu hình server.
  - Đơn hàng lưu vết `paymentMethod` và `paymentMethodId` trỏ trực tiếp đến phương thức thanh toán.

### Giai đoạn 3: Lưu Vết Voucher Trên Đơn Hàng (`orders.voucher_id`) - [x] HOÀN TẤT
- [x] **3.1. Cập nhật `order.model.ts`**:
  - Thêm `voucherId?: string` (khóa ngoại trỏ đến `vouchers.id` theo ERD Bảng 3.3) và `voucherCode?: string`.
- [x] **3.2. Cập nhật `order.validation.ts` & `order.service.ts`**:
  - Cho phép `voucherId` và `voucherCode` trong Zod Schema.
  - Khi đơn hàng áp dụng voucher thành công: Kiểm tra voucher `isActive` và `usageLimit`, gán `voucherId` / `voucherCode` vào đơn hàng và tự động cập nhật số lượt đã dùng thông qua `$inc: { usedCount: 1 }` trên `VoucherModel`. Đã có unit test tự động xác thực.
- [x] **3.3. Frontend Checkout Integration**:
  - `CheckoutComponent` tự động lấy thông tin voucher đang áp dụng từ `cartService.appliedVoucher()` và gửi kèm `voucherId`, `voucherCode` sang API tạo đơn hàng.

### Giai đoạn 4: Đồng Bộ Giỏ Hàng (`cart`) & Yêu Thích (`favorites`) - HOÀN THÀNH
- [x] **4.1. Server-side Cart API (Bảng 1.4 ERD: `cart`)**:
  - Tạo Mongoose Schema `CartItemModel` với ràng buộc duy nhất hợp chất: `UQ(userId, productId, volumeMl, isDecant)` đảm bảo khi thêm cùng một biến thể thì tăng `quantity` và cập nhật `subtotal`, không tạo dòng mới.
  - Xây dựng Zod validation (`AddToCartSchema`, `UpdateCartItemSchema`, `SyncCartSchema`) và Service `cartService` đầy đủ logic: `getCartByUserId`, `addToCart`, `updateQuantity`, `removeFromCart`, `clearCart`, `syncCart`.
  - Cung cấp REST endpoints: `GET /api/v1/cart`, `POST /api/v1/cart`, `PUT /api/v1/cart/:id`, `DELETE /api/v1/cart/:id`, `DELETE /api/v1/cart`, `POST /api/v1/cart/sync`.
  - Kết nối Frontend `CartService`: Tự động gọi API máy chủ ngầm định khi thêm, sửa số lượng, xóa sản phẩm, làm rỗng giỏ và tự động gộp (merge) giỏ hàng từ khách vãng lai sang tài khoản cá nhân khi đăng nhập.
  - Viết bộ Unit test tự động `cart.service.test.ts` (100% pass).

- [x] **4.2. Server-side Favorites/Wishlist API (Bảng 1.3 ERD: `favorites`)**:
  - Tạo Mongoose Schema `FavoriteItemModel` với ràng buộc duy nhất hợp chất: `UQ(userId, productId)` đảm bảo một khách hàng không thêm trùng lặp sản phẩm vào danh sách yêu thích.
  - Xây dựng Zod validation (`AddFavoriteSchema`, `SyncFavoritesSchema`) và Service `favoriteService` đầy đủ logic: `getFavoritesByUserId`, `addFavorite`, `removeFavorite`, `toggleFavorite`, `syncFavorites`.
  - Cung cấp REST endpoints: `GET /api/v1/favorites`, `POST /api/v1/favorites`, `DELETE /api/v1/favorites/:productId`, `POST /api/v1/favorites/toggle`, `POST /api/v1/favorites/sync`.
  - Kết nối Frontend `WishlistService`: Tự động đồng bộ và nạp snapshot từ máy chủ MongoDB, bảo toàn các trường giao diện mở rộng, tự động sync danh sách đã tim của khách vãng lai khi đăng nhập.
  - Viết bộ Unit test tự động `favorite.service.test.ts` (100% pass).

