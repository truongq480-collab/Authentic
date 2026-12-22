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
