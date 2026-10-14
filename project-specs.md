# TÀI LIỆU ĐẶC TẢ DỰ ÁN & QUY TRÌNH PHÁT TRIỂN HỆ THỐNG AUTHENTIC
> **Hệ thống Quản lý Bán lẻ Nước hoa Chiết & Điểm bán hàng tại quầy (POS + E-commerce + Admin)**

---

## 1. TỔNG QUAN HỆ THỐNG (SYSTEM OVERVIEW)

### 1.1. Mục tiêu dự án
Dự án **Authentic** là giải pháp phần mềm chuyên biệt hóa cho ngành kinh doanh nước hoa chính hãng và **nước hoa chiết** (Decant Perfume). Hệ thống tích hợp 3 trải nghiệm người dùng trên cùng một nền tảng:
1. **Khách hàng mua sắm Online (Client E-commerce)**: Tìm kiếm mùi hương theo thương hiệu/nhóm hương, trải nghiệm thử qua các dung tích chiết nhỏ (5ml, 10ml) hoặc mua chai nguyên seal (Full size 50ml, 100ml).
2. **Nhân viên thu ngân tại quầy (POS Terminal)**: Giao diện toàn màn hình, tốc độ xử lý tức thì, hỗ trợ máy quét mã vạch (Barcode Scanner), tính chiết khấu nhanh, tính tiền thừa, treo hóa đơn (Hold orders), và in hóa đơn ra máy in nhiệt K80.
3. **Quản trị viên (Admin Portal)**: Báo cáo doanh thu đa kênh, quản lý danh mục nước hoa và đặc biệt là **quản lý tồn kho dung tích gốc (ml tinh dầu hao hụt)** kết hợp **quản lý số lượng vỏ chai chiết (vỏ 5ml, vỏ 10ml)**.

### 1.2. Công nghệ chủ đạo (Tech Stack)
- **Frontend Framework**: Angular v21 (Standalone Components mặc định, SSR qua Express 5).
- **Trạng thái & Phản ứng (State Management)**: Angular Signals (`signal`, `computed`, `effect`, `input`, `output`).
- **Chiến lược render**: `ChangeDetectionStrategy.OnPush` trên 100% components.
- **Ngôn ngữ**: TypeScript 5.9 (Strict mode enabled, không dùng `any`).
- **Giao diện & Styling**: SCSS cấu trúc module, phương pháp đặt tên BEM (Block Element Modifier), thiết kế Responsive, hỗ trợ in hóa đơn nhiệt qua `@media print`.
- **Lưu trữ ngoại tuyến**: IndexedDB / LocalStorage phục vụ cơ chế offline-first cho POS khi mất mạng.

---

## 2. DATA SCHEMA CHI TIẾT (NGHIỆP VỤ NƯỚC HOA CHIẾT)

### 2.1. Phân loại & Nồng độ nước hoa
```typescript
export type PerfumeConcentration = 'EDC' | 'EDT' | 'EDP' | 'Parfum' | 'Extrait';
export type PerfumeGender = 'Men' | 'Women' | 'Unisex';
export type ScentFamily = 'Woody' | 'Citrus' | 'Floral' | 'Oriental' | 'Aromatic' | 'Gourmand' | 'Leather' | 'Aquatic';
```

### 2.2. Chi tiết Biến thể dung tích & Sản phẩm (`Product`)
Nước hoa chiết có đặc thù: Mỗi sản phẩm gốc có thể bán nguyên chai gốc (Full bottle) hoặc bán theo các dung tích chiết (Decant) với mã barcode riêng biệt để máy quét nhận diện chính xác tại quầy:
```typescript
export interface PerfumeVariant {
  id: string;                      // Mã biến thể (ví dụ: 'VAR-SAUVAGE-10ML')
  volumeMl: number;                // Dung tích: 5, 10, 20, 50, 100
  isDecant: boolean;               // true: hàng chiết, false: chai gốc nguyên seal
  price: number;                   // Giá bán lẻ VND
  costPrice: number;               // Giá vốn tính toán
  barcode: string;                 // Mã vạch dán trên thân chai (cho máy quét POS)
  stockQuantity?: number;          // Số chai chiết sẵn có sẵn (nếu có chiết sẵn)
}

export interface Product {
  id: string;
  name: string;                    // Tên nước hoa (ví dụ: 'Sauvage Eau de Parfum')
  brand: string;                   // Hãng (Dior, Chanel, Le Labo, Tom Ford...)
  concentration: PerfumeConcentration;
  gender: PerfumeGender;
  releaseYear?: number;
  origin?: string;                 // Pháp, Ý, Mỹ...
  scentFamily: ScentFamily[];      // Nhóm hương chính
  scentNotes: {
    top: string[];                 // Hương đầu
    middle: string[];              // Hương giữa
    base: string[];                // Hương cuối
  };
  description: string;
  thumbnail: string;
  images: string[];
  originalVolumeMl: number;        // Dung tích chai gốc chuẩn (ví dụ: 100ml)
  variants: PerfumeVariant[];      // Danh sách các dung tích chiết & full
  rating: number;
  reviewCount: number;
  isFeatured: boolean;
  isActive: boolean;
}
```

### 2.3. Tồn kho Tinh dầu & Vỏ chai chiết (`Inventory`)
Nghiệp vụ chiết yêu cầu trừ kho 2 chiều:
1. **Dung tích tinh dầu (ml)** trong chai gốc bị giảm khi chiết cho khách.
2. **Số lượng vỏ chai rỗng (cái)** theo từng size (5ml, 10ml) bị trừ khi lấy vỏ để chiết.
```typescript
export interface ProductJuiceInventory {
  productId: string;               // ID chai nước hoa gốc
  productName: string;
  currentJuiceMl: number;          // Số ml tinh dầu còn lại thực tế trong chai gốc
  originalBottleCapacityMl: number;// Dung tích chai gốc (100ml, 200ml)
  bottlesCount: number;            // Số chai gốc nguyên seal còn trong kho
  minAlertMl: number;              // Mức cảnh báo sắp hết nước hoa gốc (ví dụ: dưới 15ml)
  updatedAt: string;
}

export interface EmptyVialInventory {
  vialSizeMl: number;              // 5, 10, 20
  material: 'glass' | 'plastic';   // Thủy tinh / Nhựa cao cấp
  vialType: 'spray' | 'roller';    // Dạng xịt / Dạng lăn
  quantity: number;                // Số vỏ chai còn lại
  minAlertThreshold: number;       // Cảnh báo hết vỏ chai
  costPrice: number;               // Giá nhập vỏ chai
}
```

### 2.4. Đơn hàng & Phiên POS (`PosOrder`, `PosSession`)
```typescript
export interface PosCartItem {
  cartItemId: string;
  product: Product;
  selectedVariant: PerfumeVariant;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  note?: string;                   // Ghi chú (Ví dụ: Chiết trực tiếp tại chỗ)
}

export interface PosOrder {
  id: string;                      // Mã hóa đơn (Ví dụ: HD-20261014-001)
  orderType: 'POS' | 'ONLINE';
  cashierId?: string;
  cashierName?: string;
  items: PosCartItem[];
  subtotal: number;
  discountType: 'PERCENT' | 'FIXED';
  discountValue: number;
  discountAmount: number;
  finalTotal: number;
  customerPaid: number;            // Số tiền khách đưa
  changeReturn: number;            // Tiền thừa trả khách
  paymentMethod: 'CASH' | 'VIETQR' | 'CARD';
  status: 'COMPLETED' | 'HOLD' | 'CANCELLED';
  createdAt: string;
  completedAt?: string;
}

export interface HoldOrder {
  id: string;
  customerLabel: string;           // Tên gợi nhớ (ví dụ: "Anh áo xanh", "Khách bàn 2")
  items: PosCartItem[];
  savedAt: string;
}
```

---

## 3. NGUYÊN TẮC "CHIA NHỎ ĐỂ TRỊ" (MICRO-TASKING ROADMAP)

Để đảm bảo code tới đâu chắc tới đó và kiểm soát hoàn hảo lỗi:

### Giai đoạn 1: Foundation & Data Contracts (Nền móng dữ liệu & Hệ thống giao diện cơ sở)
- [ ] **Task 1.1**: Cấu hình Style Tokens (Biến màu sắc Luxury/Minimalist, Typography, Reset, Mixins, Print K80 CSS trong `src/styles/`).
- [ ] **Task 1.2**: Định nghĩa toàn bộ TypeScript Interfaces trong `src/app/core/models/` (`product`, `inventory`, `cart`, `pos`, `order`, `user`).
- [ ] **Task 1.3**: Xây dựng kho dữ liệu giả lập chuẩn xác trong `src/app/mock-data/` (`perfumes.mock.ts`, `brands.mock.ts`, `orders.mock.ts`).
- [ ] **Task 1.4**: Hiện thực các Utility Pipes trong `src/app/shared/pipes/` (`currency-vnd`, `perfume-volume`, `concentration`).
- [ ] **Task 1.5**: Hiện thực Directives trong `src/app/shared/directives/` (`auto-focus`, `barcode-listener`).

### Giai đoạn 2: Reusable UI Components & Base Layouts
- [ ] **Task 2.1**: Shared UI: `product-card` (Hiển thị thẻ nước hoa, tag nồng độ, các nút chọn chiết 5ml/10ml/gốc nhanh).
- [ ] **Task 2.2**: Shared UI: `quantity-selector` (Tăng giảm số lượng với nút bấm nhạy, chuẩn OnPush).
- [ ] **Task 2.3**: Shared UI: `rating-stars` & `confirm-dialog` (Modal xác nhận xóa/hủy đơn).
- [ ] **Task 2.4**: Layouts: `client-layout` (Header menu, logo, ô tìm kiếm nhanh, icon giỏ hàng badge, Footer).
- [ ] **Task 2.5**: Layouts: `pos-layout` (Giao diện toàn màn hình, header tối giản hiển thị ca thu ngân, đồng hồ, nút tắt/mở fullscreen).
- [ ] **Task 2.6**: Layouts: `admin-layout` (Sidebar điều hướng dashboard, danh mục, kho, đơn hàng).

### Giai đoạn 3: Core Business Services (Angular Signals)
- [ ] **Task 3.1**: `api.service.ts`: Mô phỏng gọi API lấy dữ liệu mock (hỗ trợ delay nhân tạo, phân trang, lọc tìm kiếm).
- [ ] **Task 3.2**: `storage.service.ts`: Cơ chế lưu trữ offline (lưu giỏ hàng POS, danh sách đơn treo `HoldOrders` vào LocalStorage).
- [ ] **Task 3.3**: `cart.service.ts`: Quản lý giỏ hàng Online (thêm, sửa số lượng, tính tổng giỏ bằng `computed()`).
- [ ] **Task 3.4**: `pos-cart.service.ts`: Quản lý giỏ hàng quầy POS (áp dụng giảm giá %, VNĐ, tính tiền thừa thời gian thực, lưu trữ danh sách đơn treo).
- [ ] **Task 3.5**: `barcode.service.ts`: Lắng nghe chuỗi phím nhập tốc độ cao từ máy quét mã vạch và tự động add vào giỏ hàng POS.
- [ ] **Task 3.6**: `print.service.ts`: Chuẩn bị dữ liệu và kích hoạt lệnh in hóa đơn ra máy in nhiệt khổ giấy K80 (80mm).

### Giai đoạn 4: Phân hệ Khách hàng Online (Features/Client)
- [ ] **Task 4.1**: `features/home`: Banner hero sang trọng, danh sách nhóm hương nổi bật, sản phẩm chiết bán chạy.
- [ ] **Task 4.2**: `features/products/product-list`: Bộ lọc theo Thương hiệu (Dior, Tom Ford, Le Labo...), Nhóm hương, Mức giá, Sắp xếp.
- [ ] **Task 4.3**: `features/products/product-detail`: Chi tiết các nốt hương (Top/Heart/Base), tab thông tin, bộ chọn dung tích chiết tương tác cao.
- [ ] **Task 4.4**: `features/cart/cart-page` & `checkout`: Xem giỏ hàng, nhập địa chỉ nhận hàng, chọn phương thức thanh toán.

### Giai đoạn 5: Phân hệ Bán hàng tại quầy (Features/POS)
- [ ] **Task 5.1**: `features/pos/pos-terminal`: Màn hình kép POS (Bên trái: Danh mục sản phẩm dạng lưới + tìm kiếm/quét mã; Bên phải: Bảng giỏ hàng, ô nhập tiền khách đưa, tính tiền thừa, nút thanh toán lớn).
- [ ] **Task 5.2**: `features/pos/pos-hold-orders`: Giao diện danh sách đơn tạm treo, khôi phục đơn khi khách quay lại.
- [ ] **Task 5.3**: `features/pos/receipt-preview`: Giao diện hóa đơn K80 chuẩn mực (Logo, tên shop, chi tiết món chiết, chiết khấu, QR chuyển khoản, cảm ơn).

### Giai đoạn 6: Phân hệ Quản trị (Features/Admin)
- [ ] **Task 6.1**: `features/admin/dashboard`: Thống kê doanh thu ngày/tháng, tỷ lệ đơn Online vs Tại quầy, top mùi hương bán chạy.
- [ ] **Task 6.2**: `features/admin/product-management`: Bảng danh sách sản phẩm, thêm/sửa thông tin và cấu hình các dung tích chiết.
- [ ] **Task 6.3**: `features/admin/inventory-management`: Theo dõi dung tích ml tinh dầu còn lại trong chai gốc & số lượng vỏ chai chiết tồn kho.
- [ ] **Task 6.4**: `features/admin/order-management`: Xem và xử lý đơn hàng online, lịch sử hóa đơn POS.

---

## 4. QUY TẮC LẬP TRÌNH (CODING CONVENTIONS)

1. **Angular v21 & TypeScript Standards**:
   - Mọi component đều là **Standalone** (mặc định trong v21, không khai báo `standalone: true`).
   - Sử dụng **Signals** (`signal()`, `computed()`) cho reactivity. Tuyệt đối không dùng `mutate()`, chỉ dùng `set()` hoặc `update()`.
   - Luôn đặt `changeDetection: ChangeDetectionStrategy.OnPush`.
   - Sử dụng cú pháp native control flow (`@if`, `@for`, `@switch`) thay thế cho `*ngIf`, `*ngFor`.
   - Sử dụng `inject()` function thay cho constructor parameter injection.
   - Sử dụng `input()` và `output()` function thay cho `@Input()` và `@Output()`.
   - Strict typing: Không dùng `any`. Sử dụng `unknown` hoặc generic khi cần.
2. **Container / Presentational Component Pattern**:
   - Tách biệt rõ: Component chứa logic/gọi service (Smart/Container) và Component thuần hiển thị nhận input/phát output (Dumb/Presentational).
3. **BEM Styling Convention**:
   - Đặt tên class CSS theo cấu trúc: `.block__element--modifier`.
   - Không lồng selector quá 3 cấp trong SCSS.
4. **JSDoc & Clean Code**:
   - Viết comment mô tả rõ ràng ở các hàm nghiệp vụ: tính hao hụt ml chiết, tính chiết khấu kép, buffer xử lý máy quét barcode.

---

## 5. TIÊU CHUẨN REVIEW, REFACTOR & GIT WORKFLOW

### 5.1. Tiêu chuẩn nghiệm thu (Definition of Done - DoD)
- Code chạy không có lỗi TypeScript, không có warning trong console.
- Đúng thiết kế UI sang trọng, responsive mượt mà.
- Đáp ứng WCAG AA accessibility (tương phản màu sắc, hỗ trợ bàn phím, ARIA labels).

### 5.2. Quy chuẩn Git Commit (Conventional Commits)
Mỗi micro-task hoàn thành bắt buộc commit theo định dạng:
- `feat(<module>): <mô tả tính năng mới>` (ví dụ: `feat(core): implement perfume models and inventory schemas`)
- `fix(<module>): <mô tả lỗi đã sửa>`
- `refactor(<module>): <mô tả phần tối ưu hóa code>`
- `style(<module>): <mô tả thay đổi giao diện, css>`
- `chore(<module>): <cập nhật cấu hình, dependencies>`
