# Mục Lục Tra Cứu 10 Flow Nghiệp Vụ — AUTHENTIC

> **Cách tìm siêu nhanh trong VS Code / Antigravity:**
> Bấm **`Ctrl + Shift + F`** và gõ mã thẻ tương ứng (ví dụ: **`[FLOW-03]`**) để nhảy ngay tới toàn bộ các file Frontend & Backend thuộc luồng đó.

---

## Bảng Tổng Hợp Nhanh (Cheat Sheet)

| Mã tìm nhanh | Tên Flow | Phân hệ | Vai trò trong dự án |
| :--- | :--- | :--- | :--- |
| **`[FLOW-01]`** | Xác thực & Phân quyền (Auth & RBAC) | Client / Admin / POS | Đăng nhập, đăng ký, JWT, chặn Guest vào `/checkout` |
| **`[FLOW-02]`** | Khám phá, Tìm kiếm & Chi tiết Sản phẩm | Client Storefront | Trang chủ, Danh mục, Bộ lọc, Thẻ dùng chung, Trang chi tiết PDP |
| **`[FLOW-03]`** | **Giỏ hàng, Voucher & Thanh toán Online** | **Client + Backend (CORE)** | **Luồng chính:** Giỏ Guest/User, Voucher, VietQR/COD, Trừ kho nguyên tử |
| **`[FLOW-04]`** | Tài khoản Cá nhân, Yêu thích & Đánh giá | Client Storefront | Hồ sơ, Avatar, Sổ địa chỉ, Wishlist, Theo dõi đơn & Viết/Sửa Review |
| **`[FLOW-05]`** | Nội dung & Khuyến mãi | Client Storefront | Đọc bài viết kiến thức hương thơm & Săn mã ưu đãi |
| **`[FLOW-06]`** | **Bán hàng tại quầy POS & In K80** | **Boutique POS (CORE)** | **Luồng Omnichannel:** Bán tại quầy, popup chọn biến thể, chốt đơn & in K80 |
| **`[FLOW-07]`** | Quản lý Sản phẩm, Danh mục & Giá Chiết | Admin Portal | Thêm/sửa/ẩn sản phẩm, công thức tự tính giá chiết từ Fullbox 100ml |
| **`[FLOW-08]`** | Vận hành & Xử lý Đơn hàng | Admin Portal | Duyệt đơn Online & POS (`PENDING → COMPLETED / CANCELLED`), xuất CSV |
| **`[FLOW-09]`** | Marketing, CMS & CRM | Admin Portal | Khách hàng, Nhân viên POS, Voucher, Banner, Blog CMS, Kiểm duyệt Review |
| **`[FLOW-10]`** | Báo cáo Doanh thu & Cài đặt Hệ thống | Admin Portal | Dashboard doanh thu, Top 5 tồn kho thấp, cấu hình cửa hàng & thanh toán |

---

## Chi Tiết Từng Flow (Đường dẫn file & Chức năng)

### `[FLOW-01]` Xác thực & Phân quyền (Auth & RBAC)
- **Frontend Service:** `src/app/core/services/auth.service.ts` — Quản lý trạng thái đăng nhập (`isLoggedIn`), JWT token, mở Auth Modal và tự động gọi `cartService.handleUserLogin()` sau khi đăng nhập.
- **Route Guard:** `src/app/core/guards/auth.guard.ts` — Chặn khách chưa đăng nhập truy cập `/checkout`, giữ `returnUrl` và mở Modal đăng nhập (tuân thủ ERD `orders.user_id NOT NULL`).
- **Backend API:** `src/server/routes/auth.routes.ts` — Các endpoint `/api/v1/auth/login`, `/register`, `/me`, `/password`.

### `[FLOW-02]` Khám phá, Tìm kiếm & Chi tiết Sản phẩm
- **Trang chủ:** `src/app/features/home/home.component.ts` — Banner động, Bestsellers (kèm lượt bán), Sản phẩm mới, Đánh giá cuộn ngang.
- **Danh mục & Bộ lọc:** `src/app/features/products/product-list/product-list.component.ts` — Lọc theo thương hiệu, danh mục, nhóm hương, giá & phân trang.
- **Chi tiết sản phẩm (PDP):** `src/app/features/products/product-detail/product-detail.component.ts` — Chọn dung tích `2ml–100ml`, 3 tầng hương, mô tả, đánh giá thực tế.
- **Thẻ sản phẩm dùng chung:** `src/app/shared/components/product-card/product-card.component.ts` — 1 component duy nhất cho toàn bộ Storefront kèm khay Quick-Add.
- **Backend API:** `src/server/routes/perfume.routes.ts` — REST API `/api/v1/perfumes`.

### `[FLOW-03]` Giỏ hàng, Voucher & Thanh toán Online *(LUỒNG CHÍNH)*
- **Cart Service:** `src/app/core/services/cart.service.ts` — Lưu giỏ tạm Guest (`authentic_client_cart_guest`), tự gộp khi đăng nhập (`handleUserLogin`), tự gỡ Voucher khi giỏ không đủ điều kiện.
- **Trang Giỏ hàng:** `src/app/features/cart/cart-page/cart-page.component.ts` — Đổi dung tích, số lượng, chọn món thanh toán, mở kho Voucher, chặn Guest ở `proceedToCheckout()`.
- **Trang Thanh toán:** `src/app/features/cart/checkout/checkout.component.ts` — Chọn địa chỉ, chọn phương thức thanh toán (`VIETQR` / `COD`), gọi `placeOrder()`, bật popup VietQR 15 phút & màn hình xác nhận đơn hàng.
- **Backend Cart API:** `src/server/routes/cart.routes.ts` — Đồng bộ giỏ hàng lên MongoDB.
- **Backend Order API & Nghiệp vụ:**
  - `src/server/routes/order.routes.ts` — Khóa `requireAuth` + kiểm duyệt đầu vào `Zod`.
  - `src/server/services/order.service.ts` — Kiểm tra tồn kho & voucher thật, **khấu trừ tồn kho nguyên tử (Atomic Stock Guard)** chống bán âm kho, tự hoàn kho (Rollback / `CANCELLED`).

### `[FLOW-04]` Tài khoản Cá nhân, Yêu thích & Đánh giá
- **Trang Cá nhân:** `src/app/features/profile/profile.component.ts` — Tổng quan, đổi Avatar, Sổ địa chỉ, Lịch sử đơn hàng, Đổi mật khẩu.
- **Wishlist Service:** `src/app/core/services/wishlist.service.ts` — Lưu yêu thích cho Guest và tự đồng bộ `POST /api/v1/favorites/sync` khi đăng nhập.
- **Backend API:**
  - `src/server/routes/favorite.routes.ts` — Danh sách yêu thích.
  - `src/server/routes/review.routes.ts` — Khách tạo (`POST`) và sửa đánh giá của chính mình (`PUT`, cập nhật `updated_at`), Admin ẩn/xóa.

### `[FLOW-05]` Nội dung & Khuyến mãi
- **Kiến thức nước hoa:** `src/app/features/knowledge/knowledge-page/knowledge-page.component.ts`
- **Ưu đãi & Săn mã:** `src/app/features/promotions/promotions-page/promotions-page.component.ts`
- **Backend API:** `src/server/routes/article.routes.ts`

### `[FLOW-06]` Bán hàng tại quầy POS & In hóa đơn K80 *(LUỒNG OMNICHANNEL)*
- **Màn hình POS:** `src/app/features/pos/pos-terminal/pos-terminal.component.ts` — Tách tab Nước hoa / Bộ Quà Tặng, bấm sản phẩm mở Popup chọn biến thể, chốt đơn `COMPLETED / PAID` & in hóa đơn K80.
- **POS Cart Service:** `src/app/core/services/pos-cart.service.ts` — Giỏ hàng tại quầy & quản lý đơn tạm giữ.

### `[FLOW-07]` Quản lý Sản phẩm, Danh mục & Công thức Giá Chiết (Admin)
- **Quản lý Sản phẩm:** `src/app/features/admin/products/products.component.ts` — Danh sách, thêm/sửa, ẩn/hiện sản phẩm.
- **Popup Sửa Sản phẩm dùng chung:** `src/app/features/admin/products/components/product-editor-drawer/product-editor-drawer.component.ts` — Nhập giá Fullbox `100ml` tự tính giá chiết, sắp xếp dung tích tăng dần, chọn Nhóm hương thật.
- **Thương hiệu, Danh mục & Nhóm hương:** `src/app/features/admin/categories-and-notes/categories-and-notes.component.ts`
- **Công thức Giá Chiết:** `src/app/core/utils/decant-pricing.util.ts` — Tính tự động `2ml, 5ml, 10ml, 20ml` theo hệ số & phụ phí vỏ/tem.

### `[FLOW-08]` Vận hành & Xử lý Đơn hàng (Admin)
- **Quản lý Đơn hàng:** `src/app/features/admin/orders/orders.component.ts` — Lọc đơn Online/POS, cập nhật vòng đời đơn & xuất báo cáo CSV.
- **Popup Chi tiết Đơn hàng:** `src/app/features/admin/orders/components/order-detail-modal/order-detail-modal.component.ts` — Dùng chung cho cả Dashboard và trang Đơn hàng.

### `[FLOW-09]` Marketing, CMS & CRM (Admin)
- **Khách hàng & Nhân viên:** `src/app/features/admin/customers/customers.component.ts`
- **Mã giảm giá:** `src/app/features/admin/vouchers/vouchers.component.ts`
- **Banner Quảng cáo:** `src/app/features/admin/banners/banners.component.ts`
- **Bài viết Blog:** `src/app/features/admin/blog-cms/blog-cms.component.ts`
- **Kiểm duyệt Đánh giá:** `src/app/features/admin/reviews/reviews.component.ts`

### `[FLOW-10]` Báo cáo Doanh thu & Cài đặt Hệ thống (Admin)
- **Dashboard Tổng quan:** `src/app/features/admin/dashboard/dashboard.component.ts` — Bộ lọc thời gian đồng bộ, biểu đồ doanh thu, cơ cấu 3 nhóm dung tích, Top 5 sản phẩm tồn kho thấp (bấm mở sửa trực tiếp), danh sách đơn cần xử lý.
- **Cài đặt Cửa hàng:** `src/app/features/admin/settings/settings.component.ts` — Thông tin cửa hàng & bật/tắt cổng thanh toán.
- **Backend Payment API:** `src/server/routes/payment-method.routes.ts`

---

## Bảng Tổng Hợp CRUD (Thêm · Sửa · Xóa) & Tên Biến Chi Tiết

> Dự án áp dụng **Xóa mềm (`isActive: false` / `CANCELLED`)** cho các bảng có lịch sử giao dịch (`orders`, `users`, `perfumes`, `brands`, `categories`, `payment_methods`) theo chuẩn Mục 6 tài liệu ERD để không làm vỡ khóa ngoại hay mất lịch sử đơn hàng.

### I. Phía Khách Hàng (Client CRUD)

#### 1. Tài khoản & Hồ sơ (`[FLOW-01]`, `[FLOW-04]`) — `src/server/validations/auth.validation.ts`
- **Đăng nhập (`POST /api/v1/auth/login`):** `identifier` *(email/SĐT)*, `password`, `rememberMe`
- **Đăng ký (`POST /api/v1/auth/register`):** `name`, `email`, `phone`, `password`, `birthday`, `gender` *(`'female' | 'male' | 'other'`)*, `agreedToTerms`
- **Sửa hồ sơ & Avatar (`PUT /api/v1/auth/me`):** `name`, `phone`, `avatar` / `avatarUrl`, `birthday`, `gender`, `primaryAddress`, `addresses`
- **Đổi mật khẩu (`PUT /api/v1/auth/password`):** `currentPassword`, `newPassword`

#### 2. Giỏ hàng (`[FLOW-03]`) — `src/server/validations/cart.validation.ts`
- **Thêm vào giỏ (`POST /api/v1/cart`):** `userId`, `volumeId`, `productId`, `productName`, `brand`, `volumeMl`, `isDecant`, `quantity`, `unitPrice`, `thumbnail`
- **Sửa số lượng (`PUT /api/v1/cart/:id`):** `id` *(param)*, `quantity`, `userId`
- **Gộp giỏ Guest (`POST /api/v1/cart/sync`):** `userId`, `items[]` *(`cartItemId`, `volumeId`, `productId`, `volumeMl`, `quantity`, `unitPrice`...)*
- **Xóa (`DELETE /api/v1/cart/:id` hoặc `DELETE /api/v1/cart`):** `id`

#### 3. Yêu thích (`[FLOW-04]`) — `src/server/validations/favorite.validation.ts`
- **Thêm / Bật tắt (`POST /api/v1/favorites`, `/toggle`):** `userId`, `productId`, `perfumeId`, `name`, `brand`, `notes`, `tag`, `decantPrice`, `image`
- **Gộp Guest (`POST /api/v1/favorites/sync`):** `userId`, `items[]`
- **Xóa (`DELETE /api/v1/favorites/:productId`):** `productId`

#### 4. Sổ địa chỉ (`[FLOW-04]`) — `src/server/validations/shipping-address.validation.ts`
- **Thêm / Sửa (`POST /api/v1/shipping-addresses`, `PUT /:id`):** `userId`, `receiverName` / `recipientName`, `receiverPhone` / `phone`, `receiverAddress` / `fullAddress`, `province`, `district`, `ward`, `streetAddress`, `addressType` *(`'home' | 'office' | 'salon'`)*, `isDefault`
- **Đặt mặc định / Xóa (`PATCH /:id/default`, `DELETE /:id`):** `id`

#### 5. Đơn hàng (`[FLOW-03]`, `[FLOW-08]`) — `src/server/validations/order.validation.ts`
- **Tạo đơn (`POST /api/v1/orders`):**
  - Thông tin đơn: `userId` *(bắt buộc)*, `orderChannel` *(`'ONLINE' | 'POS'`)*, `subtotal`, `discountAmount`, `voucherId`, `voucherCode`, `shippingFee`, `finalTotal`, `paymentMethod`, `paymentMethodId`, `paymentStatus` *(`'UNPAID' | 'PAID' | 'REFUNDED'`)*
  - `customer`: `name`, `phone`, `email`, `shippingAddress`, `customerNote`
  - `items[]`: `itemId`, `productId`, `volumeId`, `productName`, `brand`, `volumeMl`, `isDecant`, `quantity`, `unitPrice`, `totalPrice`, `image`
- **Khách hủy đơn (`PATCH /api/v1/orders/:id/cancel`):** `id`, `cancelReason` *(tự động hoàn tồn kho)*
- **Admin cập nhật trạng thái (`PATCH /api/v1/orders/:id/status`):** `id`, `status` *(`'PENDING' | 'CONFIRMED' | 'SHIPPING' | 'COMPLETED' | 'CANCELLED'`)*, `paymentStatus`

#### 6. Đánh giá (`[FLOW-04]`, `[FLOW-09]`) — `src/server/validations/review.validation.ts`
- **Tạo đánh giá (`POST /api/v1/reviews`):** `userId`, `userName`, `userAvatar`, `productId`, `orderDetailId` *(duy nhất — mỗi dòng đơn 1 review)*, `rating` *(1–5)*, `comment`, `images[]` *(tối đa 5 ảnh)*
- **Khách sửa đánh giá (`PUT /api/v1/reviews/:id`):** `id`, `rating`, `comment`, `images[]`
- **Admin ẩn/hiện (`PATCH /api/v1/reviews/:id/status`):** `id`, `isActive` *(hoặc `status: 'approved' | 'hidden'`)*
- **Admin xóa (`DELETE /api/v1/reviews/:id`):** `id`

---

### II. Phía Quản Trị (Admin CRUD — `requireRole(['admin'])`)

#### 7. Sản phẩm & Biến thể dung tích (`[FLOW-07]`) — `src/server/validations/perfume.validation.ts`
- **Thêm / Sửa (`POST /api/v1/perfumes`, `PUT /:id`):**
  - Sản phẩm: `id`, `name`, `brand`, `brandId`, `categoryId`, `concentration` *(`'EDC' | 'EDT' | 'EDP' | 'Parfum' | 'Extrait'`)*, `gender`, `description`, `thumbnail`, `images[]`, `scentFamily[]`, `scentNotes` *(`{ top[], middle[], base[] }`)*, `isActive`, `isHot`, `isFeatured`
  - Biến thể `variants[]`: `id`, `sku`, `barcode`, `label`, `volumeMl`, `isDecant`, `price`, `costPrice`, `stock`, `isAvailable`, `isActive`
  - Ảnh `productImages[]`: `id`, `link`, `isPrimary`, `sortOrder`
- **Ẩn/Hiện & Xóa (`PUT /:id`, `DELETE /:id`):** `id`, `isActive`

#### 8. Thương hiệu, Danh mục & Nhóm hương (`[FLOW-07]`)
- **Thương hiệu (`brand.validation.ts`):** `id`, `name`, `country`, `foundedYear`, `description`, `logo`, `banner`, `story`, `isActive`
- **Danh mục (`category.validation.ts`):** `id`, `name`, `slug`, `description`, `image`, `isActive`
- **Nhóm hương (`fragrance-group.validation.ts`):** `id`, `name`, `slug`, `isActive`

#### 9. Khách hàng & Nhân viên POS (`[FLOW-09]`) — `src/server/validations/user.validation.ts`
- **Tạo nhân viên POS (`POST /api/v1/users/staff`):** `name`, `email`, `phone`, `password`
- **Khóa / Mở khóa (`PATCH /api/v1/users/:id/status`):** `id`, `isActive`

#### 10. Mã giảm giá (`[FLOW-09]`) — `src/server/validations/voucher.validation.ts`
- **Thêm / Sửa (`POST /api/v1/vouchers`, `PATCH /:id`):** `id`, `code`, `title`, `description`, `discountType` *(`'PERCENT' | 'FIXED'`)*, `discountValue`, `minOrderValue`, `maxDiscount`, `usageLimit`, `startDate`, `expiryDate` / `endDate`, `isActive`
- **Xóa (`DELETE /api/v1/vouchers/:id`):** `id`

#### 11. Banner Quảng cáo (`[FLOW-09]`) — `src/server/validations/banner.validation.ts`
- **Thêm / Sửa (`POST /api/v1/banners`, `PATCH /:id`):** `title`, `image`, `linkUrl`, `position` *(`'HOME_SLIDER' | 'HOME_MIDDLE' | 'SIDEBAR'`)*, `sortOrder`, `startDate`, `endDate`, `isActive`
- **Xóa (`DELETE /api/v1/banners/:id`):** `id`

#### 12. Bài viết Blog (`[FLOW-09]`) — `src/server/validations/article.validation.ts`
- **Thêm / Sửa (`POST /api/v1/articles`, `PATCH /:id`):** `id`, `title`, `slug`, `summary` / `excerpt`, `content`, `image` / `thumbnail`, `category`, `author`, `tags[]`, `readTimeMinutes`, `isActive`, `isPublished`
- **Xóa (`DELETE /api/v1/articles/:id`):** `id`

#### 13. Phương thức thanh toán (`[FLOW-10]`) — `src/server/validations/payment-method.validation.ts`
- **Thêm / Sửa (`POST /api/v1/payment-methods`, `PATCH /:id`):** `id`, `code` *(`'VIETQR' | 'COD' | 'CASH'`)*, `name`, `description`, `icon`, `displayOrder`, `instructions`, `isActive`
- **Bật / Tắt nhanh (`PATCH /:id/toggle`):** `id`, `isActive`

---

## Bản Đồ Nhảy Thẳng Tới Dòng Code Thêm · Sửa · Xóa (Ctrl + Click để mở)

> **Mẹo dùng trong VS Code / Antigravity:** Giữ **`Ctrl` + Click chuột trái** vào bất kỳ link nào dưới đây (hoặc nhấn `Ctrl + Shift + V` xem bản Preview rồi bấm trực tiếp) để nhảy thẳng tới đúng file và dòng code. Link dùng đường dẫn tương đối nên hoạt động cả trên máy bạn lẫn trên GitHub.

### I. Phía Khách Hàng (Client)

| Chức năng | Thêm (`Create`) | Sửa (`Update`) | Xóa / Hủy (`Delete`) | Backend Route |
| :--- | :--- | :--- | :--- | :--- |
| **Tài khoản & Hồ sơ** | [register()](../src/app/core/services/auth.service.ts#L294) | [updateProfile()](../src/app/core/services/auth.service.ts#L358) · [changePassword()](../src/app/core/services/auth.service.ts#L397) | — | [auth.routes.ts](../src/server/routes/auth.routes.ts#L16-L32) |
| **Giỏ hàng** | [addItem()](../src/app/core/services/cart.service.ts#L546) | [updateQuantity()](../src/app/core/services/cart.service.ts#L621) | [removeItem()](../src/app/core/services/cart.service.ts#L744) · [clearCart()](../src/app/core/services/cart.service.ts#L837) | [cart.routes.ts](../src/server/routes/cart.routes.ts#L22-L42) |
| **Yêu thích** | [addToWishlist()](../src/app/core/services/wishlist.service.ts#L208) · [toggleWishlist()](../src/app/core/services/wishlist.service.ts#L261) | — | [removeFromWishlist()](../src/app/core/services/wishlist.service.ts#L240) | [favorite.routes.ts](../src/server/routes/favorite.routes.ts#L22-L37) |
| **Sổ địa chỉ** | [saveAddress()](../src/app/features/profile/components/addresses/addresses.component.ts#L235) | [saveAddress()](../src/app/features/profile/components/addresses/addresses.component.ts#L235) | [deleteAddress()](../src/app/features/profile/components/addresses/addresses.component.ts#L382) | [shipping-address.routes.ts](../src/server/routes/shipping-address.routes.ts#L24-L39) |
| **Đặt hàng** | [placeOrder()](../src/app/features/cart/checkout/checkout.component.ts#L857) | — | [PATCH /:id/cancel](../src/server/routes/order.routes.ts#L41) | [order.service.ts](../src/server/services/order.service.ts#L150) |
| **Đánh giá** | [submitReview()](../src/app/features/products/product-detail/product-detail.component.ts#L568) | [PUT /:id](../src/server/routes/review.routes.ts#L32) | — *(chỉ Admin)* | [review.routes.ts](../src/server/routes/review.routes.ts#L27-L40) |

### II. Phía Quản Trị (Admin)

| Chức năng | Thêm & Sửa (`Create / Update`) | Ẩn / Hiện / Khóa (`Toggle`) | Xóa / Hủy (`Delete / Cancel`) | Backend Route |
| :--- | :--- | :--- | :--- | :--- |
| **Sản phẩm & Biến thể** | [saveProductConfiguration()](../src/app/features/admin/products/components/product-editor-drawer/product-editor-drawer.component.ts#L578) · [addNewVariantRow()](../src/app/features/admin/products/components/product-editor-drawer/product-editor-drawer.component.ts#L350) · [removeVariantRow()](../src/app/features/admin/products/components/product-editor-drawer/product-editor-drawer.component.ts#L508) | [toggleProductVisibility()](../src/app/features/admin/products/products.component.ts#L319) | [DELETE /:id](../src/server/routes/perfume.routes.ts#L51) *(UI dùng ẩn/hiện mềm)* | [perfume.routes.ts](../src/server/routes/perfume.routes.ts#L30-L51) |
| **Thương hiệu / Danh mục / Nhóm hương** | [saveBrand()](../src/app/features/admin/categories-and-notes/categories-and-notes.component.ts#L493) · [saveCategory()](../src/app/features/admin/categories-and-notes/categories-and-notes.component.ts#L635) · [saveGroup()](../src/app/features/admin/categories-and-notes/categories-and-notes.component.ts#L715) · [saveNote()](../src/app/features/admin/categories-and-notes/categories-and-notes.component.ts#L798) | [toggleBrandVisibility()](../src/app/features/admin/categories-and-notes/categories-and-notes.component.ts#L543) · [toggleCategoryVisibility()](../src/app/features/admin/categories-and-notes/categories-and-notes.component.ts#L684) · [toggleGroupVisibility()](../src/app/features/admin/categories-and-notes/categories-and-notes.component.ts#L762) | Xóa mềm (ẩn/hiện) | [brand.routes.ts](../src/server/routes/brand.routes.ts#L22-L26) · [category.routes.ts](../src/server/routes/category.routes.ts#L22-L26) · [fragrance-group.routes.ts](../src/server/routes/fragrance-group.routes.ts#L21-L39) |
| **Đơn hàng** | [advanceOrderStatus()](../src/app/features/admin/orders/orders.component.ts#L566) · [updatePaymentStatus()](../src/app/features/admin/orders/orders.component.ts#L632) | — | [confirmCancelOrder()](../src/app/features/admin/orders/orders.component.ts#L660) *(hủy & hoàn kho)* | [order.routes.ts](../src/server/routes/order.routes.ts#L26-L41) |
| **Khách hàng & Nhân viên** | [submitCreateStaff()](../src/app/features/admin/customers/customers.component.ts#L485) | [toggleAccountLock()](../src/app/features/admin/customers/customers.component.ts#L445) · [toggleStaffStatus()](../src/app/features/admin/customers/customers.component.ts#L515) | Khóa mềm tài khoản | [user.routes.ts](../src/server/routes/user.routes.ts#L20-L25) |
| **Mã giảm giá (Voucher)** | [submitVoucherForm()](../src/app/features/admin/vouchers/vouchers.component.ts#L387) | [toggleVoucherStatus()](../src/app/features/admin/vouchers/vouchers.component.ts#L472) | [confirmDelete()](../src/app/features/admin/vouchers/vouchers.component.ts#L501) | [voucher.routes.ts](../src/server/routes/voucher.routes.ts#L22-L30) |
| **Banner Quảng cáo** | [submitBannerForm()](../src/app/features/admin/banners/banners.component.ts#L358) | [toggleBannerActive()](../src/app/features/admin/banners/banners.component.ts#L405) | [DELETE /:id](../src/server/routes/banner.routes.ts#L30) | [banner.routes.ts](../src/server/routes/banner.routes.ts#L22-L30) |
| **Bài viết Blog** | [submitArticleForm()](../src/app/features/admin/blog-cms/blog-cms.component.ts#L382) | [togglePublishStatus()](../src/app/features/admin/blog-cms/blog-cms.component.ts#L454) | [confirmDelete()](../src/app/features/admin/blog-cms/blog-cms.component.ts#L483) | [article.routes.ts](../src/server/routes/article.routes.ts#L23-L31) |
| **Đánh giá (Duyệt)** | — | [approveReview()](../src/app/features/admin/reviews/reviews.component.ts#L204) · [hideReview()](../src/app/features/admin/reviews/reviews.component.ts#L215) | [confirmDelete()](../src/app/features/admin/reviews/reviews.component.ts#L234) | [review.routes.ts](../src/server/routes/review.routes.ts#L36-L40) |
| **Cài đặt & Thanh toán** | [submitPaymentMethod()](../src/app/features/admin/settings/settings.component.ts#L401) · [saveStoreConfig()](../src/app/features/admin/settings/settings.component.ts#L513) | [onToggleMethodStatus()](../src/app/features/admin/settings/settings.component.ts#L481) | Tắt cổng thanh toán | [payment-method.routes.ts](../src/server/routes/payment-method.routes.ts#L30-L40) |
