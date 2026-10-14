# TÀI LIỆU ĐẶC TẢ DỰ ÁN AUTHENTIC HAUTE PARFUMERIE
> **Hệ thống Quản lý Bán lẻ Nước hoa Chiết Cao Cấp & Điểm Bán Hàng Tại Quầy (POS + E-commerce + Admin)**

---

## 1. TỔNG QUAN HỆ THỐNG (SYSTEM OVERVIEW)

### 1.1. Mục tiêu dự án
Dự án **Authentic** là hệ thống thương mại điện tử kết hợp POS quầy thu ngân chuyên biệt hóa cho ngành **nước hoa chính hãng và nước hoa chiết cao cấp (Haute Parfumerie Decant)**. Hệ thống giải quyết trọn vẹn 3 trải nghiệm:
1. **Khách hàng Online (Client E-commerce)**:
   - Trải nghiệm thử qua Discovery Vial (2ml), Travel Size (5ml), Signature Best Seller (10ml), Long-term (20ml) hoặc Fullbox Flacon (50ml, 70ml, 100ml).
   - Áp dụng chính sách đặc quyền: **"Thử Trước, Tự Tin Lên Fullbox" (100% Decant Cost Offset)** – Hoàn 100% tiền chai chiết khi lên Fullbox trong 30 ngày.
2. **Thu ngân tại quầy (POS Terminal)**:
   - Giao diện tối ưu thao tác nhanh, hỗ trợ máy quét mã vạch (Barcode Scanner) tự động nhận diện SKU chiết (`MFK-BR540-EXT-10ML`).
   - Tính chiết khấu nhanh (% hoặc số tiền), tiền khách đưa, tính tiền thừa thời gian thực, lưu đơn tạm treo (Hold Orders) và in nhiệt chuẩn K80 (80mm).
3. **Quản trị viên (Admin Portal)**:
   - Thống kê doanh thu đa kênh, tỷ lệ đơn Online vs Tại quầy.
   - Quản lý kho 2 chiều đặc thù: **Dung tích tinh dầu chai gốc (ml)** + **Số lượng vỏ chai rỗng (Vials: 2ml, 5ml, 10ml, 20ml)**.
   - Tự động cảnh báo ngưỡng cận Flacon (<15ml) để khui chai mới hoặc khóa biến thể 20ml.

### 1.2. Công nghệ chủ đạo (Tech Stack)
- **Frontend Framework**: Angular v21 (Standalone Components mặc định, SSR qua Express 5).
- **Trạng thái & Phản ứng (State Management)**: Angular Signals (`signal`, `computed`, `effect`, `input`, `output`).
- **Chiến lược render**: `ChangeDetectionStrategy.OnPush` trên toàn bộ components.
- **Ngôn ngữ**: TypeScript 5.9 (Strict mode enabled, không dùng `any`).
- **Giao diện & Styling**: SCSS cấu trúc module chuẩn BEM, Palette màu Bronze hoàng gia & Obsidian sang trọng, Google Fonts *Playfair Display* & *Plus Jakarta Sans*.

---

## 2. DESIGN SYSTEM: AUTHENTIC HAUTE PARFUMERIE

### 2.1. Bảng màu Nhận diện Hoàng gia (Brand Palette)
- **Primary Bronze**: `#8c5e28` (Chủ đạo hoàng gia) | Hover: `#734b1d` | Light: `#aa7b41` | Dim: `rgba(140, 94, 40, 0.12)`.
- **Metallic Gold Accents**: Nhũ vàng kim loại `#c59948` | Light: `#e6ca85` | Dim: `rgba(197, 153, 72, 0.15)`.
- **Obsidian Dark**: Than đá `#181411` | Card: `#211b17` | Border: `#2f2721` | Dim: `rgba(24, 20, 17, 0.08)`.
- **Haute Surface Cream**: Nền kem `#fcf9f4` | Dim line: `#dcdad5` | White: `#ffffff` | Low: `#f6f3ee` | High: `#eae6df`.
- **Typography Colors**: Text chính `#181411` | Text phụ `#6b625b` | Muted SKU `#9e948a` | Light text `#fcf9f4`.
- **Semantic Status**: Success `#2e7d32` | Warning `#ed6c02` | Error `#d32f2f` | Info `#0288d1`.

### 2.2. Nghệ thuật Chữ (Haute Luxury Typography)
- **Serif Font (Tiêu đề, Brand, Tên nước hoa)**: `'Playfair Display', Georgia, serif`.
- **Sans Font (Nội dung, Thông số, Giá bán, Nút bấm)**: `'Plus Jakarta Sans', -apple-system, sans-serif`.
- Hỗ trợ đầy đủ tiếng Việt không lỗi font, sử dụng `word-break: keep-all` tránh rớt từ đơn lẻ.

### 2.3. Utility Classes & Component Atoms (BEM)
- `.container`: Giới hạn max-width 1440px, padding 24px.
- `.btn-primary`: Nút nền Bronze chữ trắng, bo góc 8px, hover shadow.
- `.btn-obsidian`: Nút nền đen than đá sang trọng cho các thao tác điểm nhấn.
- `.btn-outline-gold`: Viền vàng kim mạ ánh kim sang trọng.
- `.badge-vip-gold`: Huy hiệu vàng gradient `#dfba73` -> `#c59948`.
- `.badge-decant-tag`: Tag dung tích chiết bo tròn mềm mại.
- `.haute-card`: Thẻ sản phẩm viền mỏng tinh tế, hiệu ứng hover nổi và bóng vàng gold nhẹ.

---

## 3. NGHIỆP VỤ NƯỚC HOA CHIẾT & ĐỊNH GIÁ TỰ ĐỘNG

### 3.1. Công thức Định giá ML Tự động (Dynamic ML Multiplier Formula)
$$\text{Giá bán Decant (X ml)} = \left(\frac{\text{Giá Fullbox}}{\text{Dung tích Fullbox}} \times X\right) \times (1 + \text{Tỷ lệ hao hụt}) \times \text{Hệ số biên lợi nhuận theo Size} + \text{Chi phí phụ kiện}$$

### 3.2. Bậc thang quy mô dung tích (Volume Tiers)
| Phân loại | Dung tích (X ml) | Mục đích sử dụng | Hệ số lợi nhuận | Chi phí phụ kiện bao gồm |
| :--- | :---: | :--- | :---: | :--- |
| **Vial Discovery** | **2ml** | Mẫu thử trải nghiệm | Cao nhất (1.8x – 2.2x) | Ống thủy tinh Borosilicate, vòi xịt mini, công vô trùng |
| **Travel Decant** | **5ml** | Bỏ túi du lịch | Phổ thông (1.4x – 1.6x) | Vỏ thủy tinh dày dặn, vòi xịt mạ kim loại |
| **Signature Decant** | **10ml** | Best-Seller chủ lực | Tối ưu biên lợi nhuận (1.2x – 1.4x) | Vỏ cao cấp mạ vàng 18K/bạc, tem laser QR |
| **Long-term Decant** | **20ml** | Dùng lâu tiết kiệm | Cạnh tranh (1.1x – 1.15x) | Chai chiết dung tích lớn |
| **Fullbox Flacon** | **50/70/100ml** | Chai nguyên bản | Chuẩn hãng niêm yết | Hộp nguyên seal chính hãng |

### 3.3. Tỷ lệ hao hụt dung dịch tiêu chuẩn (1.5%)
- Tự động khấu trừ **1.5%** hao hụt bay hơi và tráng ống nghiệm cho mỗi lần chiết từ chai gốc (Flacon).

### 3.4. Quản lý kho & Barcode tự động
- Tự động sinh mã SKU / Barcode: Từ mã gốc `MFK-BR540-EXT` sinh ra:
  - `MFK-BR540-EXT-2ML`
  - `MFK-BR540-EXT-5ML`
  - `MFK-BR540-EXT-10ML`
  - `MFK-BR540-EXT-20ML`
- Cảnh báo ngưỡng cận Flacon: Khi lượng ml trong chai gốc **< 15ml**, hệ thống phát cảnh báo nhân viên khui chai flacon mới và tự động vô hiệu hóa lựa chọn chiết 20ml trên website.

### 3.5. Chính sách "100% Decant Cost Offset"
- Khách mua chai chiết trong vòng 30 ngày, nếu nâng cấp lên chai Fullbox sẽ được trừ thẳng 100% số tiền chai chiết vào đơn Fullbox.

---

## 4. QUY TRÌNH MICRO-TASKING TRIỂN KHAI

Để dự án luôn trong trạng thái ổn định, sạch sẽ, không lỗi và có thể kiểm tra từng bước:

- **Bước 1 (Styles & Design System)**: Tích hợp hoàn chỉnh SCSS Global, Variables, Mixins, Typography, Reset theo chuẩn của Haute Parfumerie vào `src/styles/`.
- **Bước 2 (Core Models & Pricing Formula)**: Hiện thực toàn bộ Typescript Interfaces (`product`, `inventory`, `cart`, `pos`, `order`, `user`) kèm hàm tiện ích tính giá chiết tự động.
- **Bước 3 (Mock Data)**: Thiết lập bộ dữ liệu giả lập các dòng nước hoa Niche đình đám (Maison Francis Kurkdjian Baccarat Rouge 540, Tom Ford Oud Wood, Le Labo Santal 33, Creed Aventus, Dior Sauvage).
- **Bước 4 (Pipes & Directives)**: Hiện thực `currency-vnd`, `perfume-volume`, `concentration`, `auto-focus`, `barcode-listener`.
- **Bước 5 (Shared UI Components)**: Code các component tái sử dụng (`product-card`, `quantity-selector`, `rating-stars`, `confirm-dialog`).
- **Bước 6 (Layouts & Navigation)**: Hoàn thiện `client-layout` (Header, Footer), `pos-layout` (Fullscreen POS Header), `admin-layout` (Sidebar).
- **Bước 7 (Features Implementation)**: Triển khai lần lượt: Client Home/Products/Cart -> POS Terminal -> Admin Inventory & Orders.
