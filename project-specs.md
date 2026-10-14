# TÀI LIỆU ĐẶC TẢ DỰ ÁN AUTHENTIC HAUTE PARFUMERIE
> **Hệ thống Quản lý Bán lẻ Nước hoa Chiết Cao Cấp & Điểm Bán Hàng Tại Quầy (POS + E-commerce + Trạm San Chiết Admin)**
> *Đã phê duyệt và chốt 100% yêu cầu nghiệp vụ ngày 14/10/2026*

---

## 1. TỔNG QUAN & ĐỊNH DANH THƯƠNG HIỆU (BRAND IDENTITY)

- **Tên thương hiệu chính thức**: **AUTHENTIC Haute Parfumerie** (sử dụng nhất quán trên toàn bộ Web, Header, Footer, Hóa đơn in nhiệt K80 và Tài liệu quản trị).
- **Bộ nhận diện**: Logo vector Authentic SVG (`Authentic Haute Parfumerie Logo`).
- **Phân định trang chủ**:
  - `features/home` (`/home`): Trang chủ tổng quát (`f15e6d7ea8d9470da4884bc50aadf21a`) giới thiệu thương hiệu và các bộ sưu tập nước hoa chính hãng.
  - Trang chuyên biệt nước hoa chiết (*Decant Privé Atelier* - `fbc7c7bdc2364d12ae65aeead75a301a`): Kích hoạt khi khách hàng click vào chuyên mục **"Nước Hoa Chiết / Decant"**.

---

## 2. NỀN TẢNG KỸ THUẬT & DESIGN SYSTEM SCSS

### 2.1. Tech Stack
- **Framework**: Angular v21 (Standalone Components mặc định, SSR qua Express 5).
- **State Management**: Angular Signals (`signal`, `computed`, `effect`, `input`, `output`).
- **Change Detection**: `ChangeDetectionStrategy.OnPush` trên 100% components.
- **Styling**: SCSS cấu trúc BEM (`.block__element--modifier`), CSS Custom Properties (`:root`), Responsive Mixins.
- **Lưu trữ ngoại tuyến**: `LocalStorage` / `IndexedDB` tự động bảo lưu giỏ hàng POS, đơn tạm treo (Hold Orders) và dữ liệu trừ kho ml thực tế khi reload trang.
- **Công cụ hỗ trợ phát triển**: Thanh **Role Switcher** nổi ở góc màn hình cho phép chuyển đổi tức thì giữa 3 vai trò:
  `[Khách Mua Hàng]` | `[Thu Ngân POS]` | `[Quản Trị Admin]` để kiểm thử Guard và luồng phân quyền.

### 2.2. SCSS Color Palette & Typography Tokens
- **Primary Bronze**: `#8c5e28` (Chủ đạo hoàng gia) | Hover: `#734b1d` | Light: `#aa7b41` | Dim: `rgba(140, 94, 40, 0.12)`.
- **Metallic Gold Accents**: Nhũ vàng kim loại `#c59948` | Light: `#e6ca85` | Dim: `rgba(197, 153, 72, 0.15)`.
- **Obsidian Dark**: Than đá `#181411` | Card: `#211b17` | Border: `#2f2721` | Dim: `rgba(24, 20, 17, 0.08)`.
- **Haute Surface Cream**: Nền kem `#fcf9f4` | Dim line: `#dcdad5` | White: `#ffffff` | Low: `#f6f3ee` | High: `#eae6df`.
- **Typography Colors**: Text chính `#181411` | Text phụ `#6b625b` | Muted SKU `#9e948a` | Light text `#fcf9f4`.
- **Semantic Status**: Success `#2e7d32` | Warning `#ed6c02` | Error `#d32f2f` | Info `#0288d1`.
- **Google Fonts (Hỗ trợ tiếng Việt hoàn hảo)**:
  - Serif Headings: `'Playfair Display', Georgia, serif`
  - Sans Body/Microcopy: `'Plus Jakarta Sans', -apple-system, sans-serif`
  - Kèm quy tắc: `word-break: keep-all` chống rớt từ đơn lẻ.

---

## 3. NGHIỆP VỤ KHO CHIẾT & ĐỊNH GIÁ ĐỘNG CHI TIẾT

### 3.1. Quản lý Chai Gốc Mở Nắp (Flacon-Level Inventory)
Hệ thống quản lý tồn kho theo từng chai Flacon vật lý riêng biệt:
- **Chai đang mở nắp (#1)**: Theo dõi số ml thực tế còn lại (Ví dụ: Đang chiết dở còn 45ml / 100ml).
- **Chai nguyên seal (#2, #3)**: Lưu trữ số lượng chai còn nguyên hộp.
- **Cơ chế trừ kho**: Khi phát sinh đơn chiết, trừ trực tiếp vào Chai #1 (kèm **1.5% tỷ lệ hao hụt bay hơi và tráng ống**).
- **Cảnh báo cận Flacon (<15ml)**: Khi Chai #1 còn dưới 15ml:
  - Hệ thống cảnh báo nhân viên chuẩn bị khui chai Flacon mới.
  - Tự động vô hiệu hóa lựa chọn chiết 20ml trên website để tránh thiếu hụt.

### 3.2. Công thức Định Giá Chiết Tự Động (Dynamic ML Formula)
$$\text{Giá bán Decant (X ml)} = \left(\frac{\text{Giá Fullbox}}{\text{Dung tích Fullbox}} \times X\right) \times 1.015 \times \text{Hệ số biên lợi nhuận} + \text{Chi phí phụ kiện}$$

### 3.3. Chi phí Phụ kiện & Hệ số Lợi nhuận chuẩn
| Bậc dung tích | Quy cách vật tư | Chi phí phụ kiện | Hệ số lợi nhuận mặc định (Cho phép tùy chỉnh) |
| :---: | :--- | :---: | :---: |
| **2ml (Vial Sample)** | Ống sample thủy tinh + nắp kim loại bấm + tem nhỏ | **15.000 VNĐ** | **2.0x** |
| **5ml (Travel Size)** | Vỏ chiết rỗng + tem QR | **25.000 VNĐ** | **1.5x** |
| **10ml (Signature)** | Vỏ thủy tinh cao cấp vòi vi hạt mạ vàng/bạc + tem laser | **35.000 VNĐ** | **1.3x** (Best seller) |
| **20ml (Long-term)** | Chai chiết dung tích lớn | **50.000 VNĐ** | **1.15x** (Tiết kiệm) |
| **Fullbox Flacon** | Hộp nguyên seal chính hãng | 0 VNĐ | 1.0x (Giá niêm yết) |

*Ghi chú: Quản trị viên có toàn quyền điều chỉnh linh hoạt hệ số lợi nhuận này theo từng dòng nước hoa hoặc chiến dịch khuyến mãi.*

### 3.4. Đặc quyền "100% Decant Cost Offset"
- Khách mua chai chiết trong 30 ngày, nếu mua chai Fullbox nguyên seal sẽ được hoàn trừ 100% số tiền chai chiết vào đơn hàng Fullbox.

---

## 4. NGHIỆP VỤ POS & TRẠM SAN CHIẾT ADMIN

### 4.1. Máy POS Bán Hàng Tại Quầy
- **Chế độ quét mã vạch kép (Hybrid Barcode Scanner)**:
  - Hỗ trợ **bắt mã vạch toàn cục** trên toàn màn hình POS: Thu ngân đứng tại quầy dùng súng quét là sản phẩm tự động thêm vào giỏ hàng.
  - Đồng thời vẫn cho phép nhập/quét trực tiếp tại ô input tìm kiếm mà không bị xung đột sự kiện.
- **Tính toán thời gian thực (Signals)**: Tính chiết khấu nhanh (% hoặc VNĐ), tiền khách đưa, tính tiền thừa trả khách.
- **Thanh toán chuyển khoản VietQR tự động**: Khi chọn "Chuyển khoản / QR", hệ thống tự động sinh mã VietQR động chứa số tài khoản shop + số tiền thanh toán chính xác + mã hóa đơn để khách quét thanh toán ngay trên màn hình.
- **Treo hóa đơn (Hold Orders)**: Lưu tạm tối đa nhiều đơn hàng khi khách chưa mang đủ tiền hoặc đi chọn thêm đồ.
- **In hóa đơn nhiệt K80**: Định dạng CSS `@media print` chuẩn 80mm kích hoạt qua `window.print()` với đầy đủ logo Authentic, mã hóa đơn, chi tiết nước hoa chiết, chiết khấu và mã QR.

### 4.2. Màn hình Quản Lý Đơn Hàng & Trạm San Chiết Vật Lý (Admin)
- Đóng vai trò là **"Cầu nối giữa Đơn Hàng Online và Xưởng San Chiết Vật Lý"**.
- Kỹ thuật viên chiết nhìn rõ:
  1. Tên dòng nước hoa và mã Batch chai gốc cần lấy.
  2. Số ml chính xác cần rút bằng xi-lanh/pipette vô trùng.
  3. Loại vỏ chai phụ kiện tương ứng (2ml/5ml/10ml/20ml).
  4. Nút bấm xác nhận "Đã chiết xong" để kích hoạt lệnh trừ kho ml thực tế của chai gốc đó.

---

## 5. MAPPING CÁC ROUTE & MÀN HÌNH STITCH

| Route Angular | Component Path | Màn hình Stitch nguồn | Ghi chú thiết kế |
| :--- | :--- | :--- | :--- |
| `/` & `/home` | `features/home` | `f15e6d7ea8d9470da4884bc50aadf21a` | Trang chủ chung Authentic Haute Parfumerie |
| `/decant` | `features/home/decant-atelier` | `fbc7c7bdc2364d12ae65aeead75a301a` | Trang chuyên biệt xưởng chiết Decant Privé Atelier |
| `/products` | `features/products/product-list` | `3355dc7c6ae24fb6864cfced97eb18e9` | Danh sách nước hoa & Bộ lọc chuyên sâu |
| `/products/:id` | `features/products/product-detail` | `538536999d604569bc987dd4280f5070` | Chi tiết mùi hương & Bộ chọn dung tích chiết |
| `/cart` | `features/cart/cart-page` | `5240fb47f78c4392bdc4bb2c9080bce4` (phần giỏ) | Trang xem & cập nhật giỏ hàng online |
| `/checkout` | `features/cart/checkout` | `5240fb47f78c4392bdc4bb2c9080bce4` (phần form) | Trang thông tin giao hàng & chọn cổng thanh toán |
| `/pos` | `features/pos/pos-terminal` | `3b4369f05f994161ab12bc2cc28f720e` | Máy POS bán hàng & chiết tại quầy (Fullscreen) |
| `/admin/dashboard` | `features/admin/dashboard` | `50b05a1448ce4f88bb8fd8fa21cd396a` | Thống kê doanh thu & Cảnh báo kho chiết (<15ml) |
| `/admin/products` | `features/admin/product-management` | `f2d26a93ee95442db9a583e4180c41f7` | Quản lý sản phẩm, thương hiệu & giá chiết |
| `/admin/orders` | `features/admin/order-management` | `ed87d2fa02ca4930bc0cd4a9f4aba716` | Quản lý đơn hàng & Trạm san chiết vật lý |
| *Layout Header* | `layouts/client-layout/header` | `c6c3e5e7be9b4aec97c4620601346231` | Header độc lập thương hiệu Authentic |
| *Layout Footer* | `layouts/client-layout/footer` | `00858cc75d584a37a5872e9089aac3dc` | Footer độc lập chuẩn mực |

---

## 6. PHỤ LỤC: DANH SÁCH ĐỐI CHIẾU 19 PHẢN HỒI PHÊ DUYỆT (14/10/2026)

Dưới đây là bảng đối chiếu nguyên văn 19 phản hồi của bạn vào các mục tương ứng trong tài liệu:

| STT | Câu hỏi / Vấn đề làm rõ | Lựa chọn / Ý kiến chỉ đạo của bạn | Vị trí lưu trữ trong tài liệu |
| :---: | :--- | :--- | :--- |
| **1** | Tên gọi & Logo thương hiệu chính thức | *"Dùng phương án A cho toàn bộ thương hiệu"* (AUTHENTIC Haute Parfumerie, dùng logo Authentic SVG) | [Mục 1, Dòng 9 - 10](file:///c:/Authentic/project-specs.md#L9-L10) |
| **2** | Header độc lập: Có menu dropdown & flyout giỏ hàng không? | *"Không"* (Giữ Header tinh gọn, chuyển trang giỏ hàng chuẩn) | [Mục 5, Dòng 107](file:///c:/Authentic/project-specs.md#L107) |
| **3** | Footer độc lập: Dùng component riêng? | *"Đúng"* (Sử dụng màn hình Footer độc lập của Stitch) | [Mục 5, Dòng 108](file:///c:/Authentic/project-specs.md#L108) |
| **4** | Lựa chọn Trang chủ chính thức (`/home`) | *"Trang chủ chính thức là trang chủ chung, còn trang kia chỉ xuất hiện khi client bấm vào chai chiết (decant) thôi"* | [Mục 1, Dòng 11 - 13](file:///c:/Authentic/project-specs.md#L11-L13) & [Mục 5, Dòng 97-98](file:///c:/Authentic/project-specs.md#L97-L98) |
| **5** | Bộ lọc danh sách sản phẩm | *"Đúng vậy"* (Lọc đa chiều theo Hãng, Nhóm hương, Nồng độ, Giá) | [Mục 5, Dòng 99](file:///c:/Authentic/project-specs.md#L99) |
| **6** | Bộ chọn dung tích trang chi tiết | *"Đúng"* (Chọn giữa 2ml, 5ml, 10ml, 20ml hoặc Fullbox 70ml/100ml) | [Mục 5, Dòng 100](file:///c:/Authentic/project-specs.md#L100) |
| **7** | Cấu trúc Giỏ hàng & Thanh toán Online | *"Tách làm 2 trang riêng, sẽ thêm trang đang thiếu sau"* (`/cart` riêng, `/checkout` riêng) | [Mục 5, Dòng 101-102](file:///c:/Authentic/project-specs.md#L101-L102) |
| **8** | Bố cục màn hình POS | *"Đúng"* (Trái: Lưới sản phẩm + Quét mã / Phải: Giỏ hàng + Tính tiền) | [Mục 4.1, Dòng 74-81](file:///c:/Authentic/project-specs.md#L74-L81) |
| **9** | Admin Dashboard | *"Đúng"* (Biểu đồ doanh thu, cảnh báo chai gốc <15ml, thống kê đơn chiết) | [Mục 5, Dòng 104](file:///c:/Authentic/project-specs.md#L104) |
| **10** | Admin Quản lý sản phẩm | *"Đúng vậy"* (Cấu hình giá, nồng độ, nhóm hương, dung tích chiết) | [Mục 5, Dòng 105](file:///c:/Authentic/project-specs.md#L105) |
| **11** | Vai trò Màn hình Admin Quản lý Đơn hàng | *"Frame này đóng vai trò là 'Cầu nối giữa Đơn Hàng Online và Xưởng San Chiết Vật Lý'. Nhờ màn hình này, kỹ thuật viên chiết không bao giờ bị nhầm lẫn giữa hàng chục chai nước hoa đắt đỏ, biết rõ cần rút bao nhiêu ml, vào loại vỏ chai nào, đúng mã Batch nào, và hệ thống tự động trừ kho nguyên liệu chính xác đến từng mililit!"* | [Mục 4.2, Dòng 83 - 89](file:///c:/Authentic/project-specs.md#L83-L89) |
| **12** | Cơ chế Máy quét mã vạch (Barcode Scanner) | *"Chọn cả 2"* (Bắt mã toàn cục tốc độ cao trên toàn màn hình POS VÀ cho phép nhập/quét tại ô tìm kiếm) | [Mục 4.1, Dòng 75 - 77](file:///c:/Authentic/project-specs.md#L75-L77) |
| **13** | In nhiệt khổ K80 | *"Đúng"* (Dùng `window.print()` với `@media print` 80mm) | [Mục 4.1, Dòng 81](file:///c:/Authentic/project-specs.md#L81) |
| **14** | Thanh toán VietQR động tại quầy POS | *"Có"* (Sinh mã VietQR động chứa STK + Số tiền hóa đơn + Mã đơn) | [Mục 4.1, Dòng 79](file:///c:/Authentic/project-specs.md#L79) |
| **15** | Quản lý kho chai gốc (Flacon-Level) | *"Chọn phương án 1"* (Quản lý cụ thể từng chai: Chai #1 mở nắp, Chai #2 nguyên seal, trừ vào Chai #1) | [Mục 3.1, Dòng 44 - 51](file:///c:/Authentic/project-specs.md#L44-L51) |
| **16** | Chi phí phụ kiện vỏ chai chiết theo size | *"2ml: 15.000 VNĐ; 5ml: 25.000 VNĐ; 10ml: 35.000 VNĐ; 20ml: 50.000 VNĐ"* | [Mục 3.3, Bảng dòng 56 - 63](file:///c:/Authentic/project-specs.md#L56-L63) |
| **17** | Hệ số biên lợi nhuận theo size | *"Cho phép linh hoạt"* (Mặc định 2ml: 2.0x, 5ml: 1.5x, 10ml: 1.3x, 20ml: 1.15x nhưng cho phép chỉnh sửa trong Admin) | [Mục 3.3, Dòng 65](file:///c:/Authentic/project-specs.md#L65) |
| **18** | Lưu trữ ngoại tuyến LocalStorage | *"Có"* (Tự động lưu giỏ hàng POS, đơn tạm treo Hold Orders, dữ liệu trừ kho ml) | [Mục 2.1, Dòng 24](file:///c:/Authentic/project-specs.md#L24) |
| **19** | Thanh Role Switcher hỗ trợ kiểm thử | *"Có"* (Thanh chuyển đổi vai trò nhanh Khách / POS / Admin) | [Mục 2.1, Dòng 25 - 26](file:///c:/Authentic/project-specs.md#L25-L26) |
