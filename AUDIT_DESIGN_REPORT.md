# BÁO CÁO ĐỐI CHIẾU & KIỂM TOÁN TÍNH ĐỒNG NHẤT HỆ THỐNG THIẾT KẾ
## GIỮA TÀI LIỆU `DESIGN.md` VÀ TOÀN BỘ CÁC TRANG TRONG DỰ ÁN AUTHENTIC HAUTE PARFUMERIE
> **Ngày lập báo cáo:** 15/10/2026  
> **Tài liệu quy chuẩn gốc:** [DESIGN.md](file:///c:/Authentic/DESIGN.md) *(Trích xuất từ Stitch Project `projects/17677554670789020553`)*  
> **Mục tiêu:** Rà soát tính đồng nhất về Màu sắc, Kiểu chữ, Hình khối (Shapes), Bố cục và Thành phần giao diện trên toàn bộ mã nguồn để lập kế hoạch chỉnh sửa chuẩn xác 100%.

---

## 1. BẢNG TỔNG HỢP MỨC ĐỘ ĐỒNG NHẤT (DESIGN SYSTEM SCORECARD)

| Hạng mục kiểm toán | Mức độ đồng nhất | Trạng thái hiện tại | Vấn đề cốt lõi cần điều chỉnh |
| :--- | :---: | :---: | :--- |
| **1. Bảng màu & Design Tokens** | **85%** | Tương đối tốt | Cần bổ sung các cấp độ `surface-container` (`#F0EDE9`, `#EBE8E3`, `#E5E2DD`) và tinh chỉnh mã Hex màu đen Obsidian (`#141210` thay vì `#181411`). |
| **2. Hình khối & Góc bo (Shapes)** | **40%** | **Lệch chuẩn lớn** | `DESIGN.md` quy định **Góc vuông 90 độ (`roundedness: 0`)** cho thẻ card, modal, nút bấm. Mã nguồn hiện tại đang dùng bo tròn `border-radius: 8px - 12px` và pill button. |
| **3. Hệ thống Kiểu chữ (Typography)** | **75%** | Khá tốt | Đã nạp đúng font `Playfair Display` + `Plus Jakarta Sans`, nhưng nhiều component đang gán cỡ chữ ad-hoc (`2.25rem`, `1.875rem`) thay vì dùng class token chuẩn. |
| **4. Header & Footer Master** | **90%** | Rất tốt | Bám sát cấu trúc 3 tầng Header và 4 tầng Footer. Cần tinh chỉnh góc bo các ô input/button về sắc cạnh. |
| **5. Trang chủ (`/home`)** | **50%** | **Thiếu nội dung** | Mới có Hero tối màu và lưới 4 sản phẩm. Thiếu 6 section lớn của Stitch (Hero bottle amber, Danh mục 4 ô, Grid thương hiệu, Cam kết phòng Lab vô trùng, Đánh giá, Voucher). |
| **6. Danh sách sản phẩm (`/products`)** | **45%** | **Thiếu nội dung** | Thiếu toàn bộ **Sidebar bộ lọc đa chiều (Faceted filter)** bên trái (Brand, Nhóm hương, Giới tính, Slider khoảng giá, Nồng độ) và thanh Sắp xếp / Phân trang. |
| **7. Chi tiết sản phẩm (`/products/:id`)** | **65%** | Khá | Logic chọn size và giá động rất tốt. Thiếu Gallery ảnh con, Thước đo độ lưu/tỏa hương, 4 bước chiết vô trùng và khối Đánh giá khách hàng. |
| **8. Giỏ hàng & Thanh toán (`/cart`, `/checkout`)** | **80%** | Tốt | Luồng nghiệp vụ và VietQR hoàn chỉnh. Cần bổ sung thanh tiến trình Free Ship/Hộp quà và ô nhập mã Voucher. |
| **9. Máy POS Bán hàng (`/pos`)** | **60%** | **Lệch tông màu** | Stitch thiết kế máy POS theo **Light Mode kem ngà (`#FCF9F4`)** sang trọng. Mã nguồn hiện tại lại code theo **Dark Mode nền đen (`#14100D`)**. |
| **10. Admin Dashboard & Trạm chiết (`/admin`)** | **75%** | Tốt | Trạm chiết vật lý 2 cột bám sát nghiệp vụ. Dashboard thiếu khối card ngang cảnh báo Flacon <15ml và 2 biểu đồ trực quan. |

---

## 2. BỐN NHÓM BẤT ĐỒNG NHẤT CỐT LÕI (CORE DISCREPANCIES)

### 2.1. Nhóm 1: Bất đồng nhất về Hình khối & Góc bo (Shapes & Radii)
* **Quy chuẩn tại [DESIGN.md#L169](file:///c:/Authentic/DESIGN.md#L169) (Mục 5.1)**:
  * Triết lý **Sharp, Razor-Cut Contours (`roundedness: 0`)**: Góc cắt sắc sảo vuông vức 90 độ, lấy cảm hứng từ chai nước hoa pha lê vát cạnh và hộp quà bespoke.
  * Thẻ Card, Hộp thoại Modal, Nút bấm (Primary, Secondary), Ô nhập liệu đều phải giữ **góc vuông 90 độ**.
  * Bo tròn (`border-radius: 9999px`) **chỉ dành riêng cho chi tiết vi mô**: chấm màu swatch nốt hương, avatar người dùng và icon ghim tròn.
* **Thực tế trong mã nguồn dự án**:
  * File [src/styles/_variables.scss](file:///c:/Authentic/src/styles/_variables.scss): Đang định nghĩa `$radius-base: 8px;`, `$radius-lg: 12px;`, `$radius-xl: 16px;`.
  * File [product-card.component.scss](file:///c:/Authentic/src/app/shared/components/product-card/product-card.component.scss): `.perfume-card { border-radius: $radius-lg; }` (Bo tròn 12px).
  * File [header.component.scss](file:///c:/Authentic/src/app/layouts/client-layout/header/header.component.scss): Ô tìm kiếm `.header__search-input` đang bo tròn `border-radius: $radius-full`.
  * Các nút bấm `.btn-primary`, `.btn-obsidian` đang bo tròn `border-radius: 8px`.
* **Hướng chỉnh sửa**:
  * Đặt `$radius-base: 0px;` hoặc `$radius-base: 2px;` cho các khối card, container, button để đồng nhất với tinh thần kiến trúc Haute Parfumerie của Stitch.

---

### 2.2. Nhóm 2: Lệch tông màu tổng thể màn hình POS Thu Ngân (`/pos`)
* **Quy chuẩn Stitch (`3b4369f05f994161ab12bc2cc28f720e` - `pos.png`)**:
  * Máy POS bán hàng tại salon được thiết kế trên **nền sáng ấm Haute Cream (`#FCF9F4`)**.
  * Các thẻ sản phẩm nền trắng `#FFFFFF`, viền xước mỏng `1px solid rgba(20, 18, 16, 0.08)`.
  * Cột giỏ hàng hóa đơn bên phải có nền trắng `#FFFFFF`, viền xước mỏng, chữ đen tương phản cao.
  * Điểm xuyết các nút bấm lọc hãng (MFK, Le Labo, Kilian...) màu trắng viền xước.
* **Thực tế trong mã nguồn dự án**:
  * File [pos-terminal.component.scss](file:///c:/Authentic/src/app/features/pos/pos-terminal/pos-terminal.component.scss#L8):
    ```scss
    .pos-terminal {
      background-color: #14100d; // Nền đen tuyền
      color: #e5dfd5;
    }
    .pos-catalog__search-bar { background-color: #1a1511; }
    .pos-catalog__input { background-color: #0e0b09; }
    ```
  * Giao diện POS đang biến thành giao diện Dark Mode toàn bộ, làm lệch hoàn toàn khỏi thiết kế salon thanh lịch màu kem sáng của Stitch.
* **Hướng chỉnh sửa**:
  * Chuyển đổi `.pos-terminal` sang nền `$color-surface` (`#FCF9F4`), thẻ sản phẩm sang `$color-surface-lowest` (`#FFFFFF`), chữ đậm `$text-primary` (`#181411`), chỉ giữ lại thanh Topbar và nút thanh toán chính màu Obsidian/Bronze.

---

### 2.3. Nhóm 3: Các Section bị thiếu trên Storefront (Trang chủ & Danh mục)
* **Trang chủ (`/home` - Stitch `f15e6d7ea8d9470da4884bc50aadf21a`)**:
  * Mã nguồn hiện tại [home.component.html](file:///c:/Authentic/src/app/features/home/home.component.html) chỉ có 71 dòng, gồm 1 hero và 1 lưới 4 sản phẩm.
  * **Các section đang thiếu**:
    1. Ảnh Hero lớn bên phải phát sáng màu hổ phách + Thẻ nổi *"Vial Mẫu Thử Đặc Biệt Baccarat Rouge 540 Extrait 280.000đ"* + 3 chỉ số thống kê (`1.500+ Mẫu`, `100% Nguyên bản`, `4.9★ Đánh giá`).
    2. Thanh 4 huy hiệu niềm tin ngang dưới Hero (*Bảo hành trọn đời, Giao hỏa tốc 2H, Đổi trả 7 ngày, Tư vấn 24/7*).
    3. Khối **"Danh Mục Nổi Bật"** (4 card lớn: Nước hoa Nam, Nước hoa Nữ, Nước hoa Niche, Nước hoa Chiết).
    4. Khối **"Các Nhà Nước Hoa Hàng Đầu"** (Grid logo thương hiệu: Creed, MFK, Le Labo, Tom Ford, Kilian, Byredo, Diptyque, Parfums de Marly).
    5. Khối nền đen **"Nghệ Thuật Chiết Hương & Cam Kết Vĩnh Viễn"** (Tiến độ phòng vô trùng 99.8%, 4 thẻ tính năng).
    6. Khối **"Cảm Nhận Khách Hàng"** (3 cards review 5 sao).
    7. Banner nhận Voucher 100.000đ cho đơn chiết đầu tiên.
* **Trang danh sách sản phẩm (`/products` - Stitch `3355dc7c6ae24fb6864cfced97eb18e9`)**:
  * Mã nguồn hiện tại [product-list.component.html](file:///c:/Authentic/src/app/features/products/product-list/product-list.component.html) chỉ có 46 dòng với 3 nút lọc thô sơ trên đỉnh.
  * **Thành phần đang thiếu**:
    1. Bố cục 2 cột (12-column grid): Sidebar trái (~280px) + Lưới sản phẩm phải.
    2. Sidebar bộ lọc đa chiều (Faceted filter): Lọc theo Loại hình (Chiết / Fullbox), Thương hiệu (Creed, MFK, Roja...), Nhóm hương (Woody, Floral, Marine, Oriental...), Giới tính (Nam, Nữ, Unisex), Thanh trượt khoảng giá, Dung tích chiết.
    3. Hộp thoại *"Chưa chọn được mùi hương signature? Chat với Concierge"*.
    4. Thanh công cụ trên lưới sản phẩm: Breadcrumb, Số lượng tìm thấy (342 sản phẩm), Dropdown sắp xếp, các chip bộ lọc đang chọn cho phép bấm `(x)` để xóa, và phân trang.

---

### 2.4. Nhóm 4: Bất đồng nhất trong Tokens SCSS & Typography
* **Về Màu Sắc**:
  * [DESIGN.md#L30](file:///c:/Authentic/DESIGN.md#L30) quy định màu đen Obsidian là `#141210`, trong khi `src/styles/_variables.scss` đang đặt `$color-obsidian: #181411;`.
  * `DESIGN.md` có token `primary-container: #FFE3C9` và chuỗi surface elevation (`#FFFFFF`, `#F6F3EE`, `#F0EDE9`, `#EBE8E3`, `#E5E2DD`, `#DCDAD5`), trong khi `_variables.scss` thiếu một số biến này.
* **Về Typography**:
  * `DESIGN.md` quy định font size `label-caps` là **11px**, trọng số 600, tracking **+0.15em**, in hoa. Một số nơi trong component đang đặt font-size `0.75rem` (12px) hoặc `0.8125rem` (13px).
  * Quy tắc `word-break: keep-all` chưa được gán toàn cục vào thẻ `h1, h2, h3, h4, h5, h6` dẫn đến nguy cơ ngắt từ tiếng Việt không tự nhiên trên màn hình nhỏ.

---

## 3. CHI TIẾT ĐỐI CHIẾU TỪNG MÀN HÌNH (PAGE-BY-PAGE AUDIT)

### 3.1. Header & Footer Layout (`src/app/layouts/client-layout/`)
* **Tệp tin kiểm tra**:
  - [header.component.html](file:///c:/Authentic/src/app/layouts/client-layout/header/header.component.html) & [header.component.scss](file:///c:/Authentic/src/app/layouts/client-layout/header/header.component.scss)
  - [footer.component.html](file:///c:/Authentic/src/app/layouts/client-layout/footer/footer.component.html) & [footer.component.scss](file:///c:/Authentic/src/app/layouts/client-layout/footer/footer.component.scss)
* **Đánh giá chi tiết**:
  * **Header**: Đã có 3 tầng rất chuẩn mực. Topbar đen, hàng giữa đầy đủ Logo, ô search, wishlist, cart kèm giá tiền, avatar người dùng có sao VIP.
  * **Footer**: Đã có đầy đủ 4 tầng gồm 4 trụ cột cam kết, form newsletter VIP 15%, 4 cột thông tin boutique và bản quyền thanh toán.
* **Điểm cần sửa**:
  1. Thay ảnh đại diện avatar người dùng mẫu sang ảnh chân dung quý cô champagne luxury như trong Stitch (`0f92518b67394d70a73161e5d9cb8032`).
  2. Các nút shortcut test `[Máy POS Thu Ngân]` và `[Trạm Chiết Admin]` đang nằm lộ trên menu chính của khách; nên chuyển xuống góc dưới (như thanh Role Switcher) để trả lại thanh menu tinh khôi 6 mục như Stitch.

---

### 3.2. Trang chủ tổng quát (`/home` & `/decant`)
* **Tệp tin kiểm tra**:
  - [home.component.html](file:///c:/Authentic/src/app/features/home/home.component.html) & [home.component.scss](file:///c:/Authentic/src/app/features/home/home.component.scss)
* **Đánh giá chi tiết**:
  * Logic chuyển đổi giữa chế độ Trang chủ chung và Decant Privé Atelier (`isDecantPriveMode`) hoạt động tốt.
  * Tuy nhiên, diện mạo trang chủ hiện tại quá ngắn, chưa tạo được hiệu ứng "Wow" choáng ngợp như bản thiết kế Stitch cao cấp (Stitch Home dài 9.502px, Decant dài 11.788px).
* **Điểm cần sửa**:
  1. Cấu trúc lại Hero 2 cột: Cột trái chữ + thống kê, cột phải ảnh chai nước hoa hổ phách + card nổi `Vial Mẫu Thử Đặc Biệt`.
  2. Bổ sung 4 Section lớn:
     - Khối 4 danh mục nổi bật (Nam, Nữ, Niche, Chiết).
     - Khối Grid 8 thương hiệu hàng đầu thế giới (Creed, MFK, Le Labo, Tom Ford, Kilian, Byredo, Diptyque, Parfums de Marly).
     - Khối đen Cam kết phòng chiết vô trùng ISO 14644 (Tiến độ 99.8%).
     - Khối Cảm nhận khách hàng (3 cards đánh giá thực tế).

---

### 3.3. Trang danh sách sản phẩm (`/products`)
* **Tệp tin kiểm tra**:
  - [product-list.component.html](file:///c:/Authentic/src/app/features/products/product-list/product-list.component.html) & [product-list.component.scss](file:///c:/Authentic/src/app/features/products/product-list/product-list.component.scss)
* **Đánh giá chi tiết**:
  * Thẻ `app-product-card` rất đẹp và bám sát thiết kế, có bộ chọn dung tích nhanh trên card.
  * Khuyết thiếu lớn nhất là **toàn bộ thanh Sidebar lọc đa chiều**.
* **Điểm cần sửa**:
  1. Chuyển bố cục sang lưới 12 cột: `Sidebar (col-3 / 280px)` + `Main Catalog (col-9)`.
  2. Xây dựng Sidebar Faceted Filters với Accordion:
     - Checkbox thương hiệu.
     - Sensory pills chọn nhóm hương thơm (Gỗ, Hoa cỏ, Biển, Phương Đông).
     - Radio chọn Giới tính (Nam, Nữ, Unisex).
     - Slider khoảng giá tiền.
     - Nút reset bộ lọc và box tư vấn Olfactory Concierge.
  3. Thêm thanh công cụ: Số lượng sản phẩm tìm thấy, Dropdown sắp xếp giá/bán chạy, các chip tag đang lọc, và phân trang.

---

### 3.4. Trang chi tiết sản phẩm (`/products/:id`)
* **Tệp tin kiểm tra**:
  - [product-detail.component.html](file:///c:/Authentic/src/app/features/products/product-detail/product-detail.component.html) & [product-detail.component.scss](file:///c:/Authentic/src/app/features/products/product-detail/product-detail.component.scss)
* **Đánh giá chi tiết**:
  * Bộ chọn dung tích chiết phân đoạn (2ml, 5ml, 10ml, 20ml, Fullbox) hoạt động rất mượt mà với công thức Dynamic ML Multiplier.
  * Banner *100% Decant Cost Offset* đã có mặt.
* **Điểm cần sửa**:
  1. Thêm cụm 4 ảnh thumbnail góc chụp khác nhau dưới ảnh sản phẩm chính.
  2. Bổ sung nút bấm kép: Nút *"MUA NGAY (GIAO HỎA TỐC 2H TRONG NGÀY)"* bên cạnh nút *"Thêm vào giỏ hàng"*.
  3. Bổ sung khối đồ họa trực quan **"Đặc Tính Mùi Hương"** (Thanh đo độ lưu hương > 12h, độ tỏa hương 2m, thời điểm khuyên dùng).
  4. Bổ sung khối **"4 Bước Chiết Vô Trùng Khép Kín"** minh họa quy trình phòng Lab.
  5. Bổ sung phần Đánh giá khách hàng chi tiết (Phân phối sao 5.0, ảnh feedback thực tế) và Lưới sản phẩm tương tự cùng thương hiệu.

---

### 3.5. Trang giỏ hàng & Thanh toán (`/cart` & `/checkout`)
* **Tệp tin kiểm tra**:
  - [cart-page.component.html](file:///c:/Authentic/src/app/features/cart/cart-page/cart-page.component.html)
  - [checkout.component.html](file:///c:/Authentic/src/app/features/cart/checkout/checkout.component.html)
* **Đánh giá chi tiết**:
  * Tách làm 2 trang riêng theo đúng phê duyệt của tài liệu đặc tả [project-specs.md#L124](file:///c:/Authentic/project-specs.md#L124).
  * Nghiệp vụ tính tiền, miễn phí ship trên 1 triệu, sinh mã VietQR chuyển khoản động chạy hoàn hảo.
* **Điểm cần sửa**:
  1. Thêm thanh tiến trình nhận quà Free Ship: *"Chỉ cần mua thêm 150.000đ để nhận đặc quyền Hộp quà Sơn mài & Túi vải L'Élixir"*.
  2. Bổ sung ô nhập mã Voucher (gợi ý sẵn mã `VIP10`, `ELIXIR100K`) vào phần tóm tắt đơn hàng.
  3. Thống nhất góc bo thẻ card và nút bấm về góc vuông 90 độ.

---

### 3.6. Máy POS bán hàng tại quầy (`/pos`)
* **Tệp tin kiểm tra**:
  - [pos-terminal.component.html](file:///c:/Authentic/src/app/features/pos/pos-terminal/pos-terminal.component.html) & [pos-terminal.component.scss](file:///c:/Authentic/src/app/features/pos/pos-terminal/pos-terminal.component.scss)
* **Đánh giá chi tiết**:
  * Đầy đủ nghiệp vụ chuyên sâu: Bắt mã vạch kép, tính tiền thừa, thanh toán VietQR động, lưu tạm đơn treo (Hold Orders), in nhiệt K80.
* **Điểm cần sửa**:
  1. **Đổi tông màu sang Light Mode (`#FCF9F4`)**: Đổi nền tổng thể từ đen `#14100D` sang màu kem ngà, thẻ sản phẩm nền trắng `#FFFFFF`, viền xước mỏng như Stitch `pos.png`.
  2. Bổ sung **vạch ml Flacon và chấm màu trạng thái tồn kho** trên từng thẻ sản phẩm POS (Chấm xanh: 85ml, Chấm cam: 22ml, Chấm đỏ nhấp nháy: `CẬN NẮP FLACON 6ml`).
  3. Thêm thanh nút bấm lọc nhanh các Hãng nước hoa (MFK, Le Labo, Kilian, Tom Ford...) phía trên lưới sản phẩm.
  4. Thêm tab chuyển đổi đa đơn hàng (`Đơn #01`, `Đơn #02 treo`, nút `[+]`).

---

### 3.7. Admin Dashboard & Trạm san chiết (`/admin/*`)
* **Tệp tin kiểm tra**:
  - [dashboard.component.html](file:///c:/Authentic/src/app/features/admin/dashboard/dashboard.component.html)
  - [order-management.component.html](file:///c:/Authentic/src/app/features/admin/order-management/order-management.component.html)
  - [product-management.component.html](file:///c:/Authentic/src/app/features/admin/product-management/product-management.component.html)
* **Đánh giá chi tiết**:
  * Trạm san chiết vật lý [order-management.component.html](file:///c:/Authentic/src/app/features/admin/order-management/order-management.component.html) chia 2 cột rất đẹp: Queue đơn bên trái và Phiếu điều phối phòng Lab bên phải, tính toán chính xác 1.5% hao hụt bay hơi và trừ kho Flacon.
  * Màn hình định giá [product-management.component.html](file:///c:/Authentic/src/app/features/admin/product-management/product-management.component.html) có sẵn bảng điều khiển công thức `Dynamic ML Multiplier`.
* **Điểm cần sửa**:
  1. Trên Dashboard: Bổ sung khối card ngang **"CẢNH BÁO TỒN KHO NGUY CẤP: Flacon Gốc Sắp Cạn (< 15ml)"** với 4 chai flacon cảnh báo và 2 nút thao tác nhanh: `Tạm ẩn 20ml` & `Khui chai mới`.
  2. Trên Dashboard: Bổ sung 2 biểu đồ trực quan (Biểu đồ cột xu hướng chiết vs fullbox và Donut chart tỷ trọng doanh thu).

---

## 4. KẾ HOẠCH HÀNH ĐỘNG & HƯỚNG DẪN CHỈNH SỬA (ACTION PLAN)

Dưới đây là thứ tự ưu tiên các bước triển khai để đồng bộ hóa 100% dự án với `DESIGN.md`:

### Bước 1: Chuẩn hóa Tokens & Hình khối toàn cục (Global Styles)
* Cập nhật file `src/styles/_variables.scss`:
  * Đặt `$color-obsidian: #141210;`
  * Đặt `$radius-base: 0px;` và `$radius-lg: 2px;`
  * Thêm các biến container: `$color-surface-container: #F0EDE9;`, `$color-surface-container-high: #EBE8E3;`
  * Bổ sung `word-break: keep-all;` vào các thẻ heading trong `src/styles/_reset.scss`.

### Bước 2: Nâng cấp Trang Chủ (`/home`) bám sát Stitch
* Bổ sung các section còn thiếu vào `src/app/features/home/home.component.html`:
  * Hero 2 cột kèm ảnh phát sáng hổ phách và card nổi.
  * Khối 4 danh mục nổi bật (Nam, Nữ, Niche, Chiết).
  * Khối logo 8 thương hiệu đối tác lừng danh.
  * Khối nền đen Cam kết phòng chiết vô trùng ISO (99.8%).
  * Khối Cảm nhận khách hàng & Banner voucher 100k.

### Bước 3: Nâng cấp Trang Danh Sách Nước Hoa (`/products`)
* Tái cấu trúc `src/app/features/products/product-list/product-list.component.html`:
  * Xây dựng Sidebar lọc đa chiều (Brand, Nhóm hương, Giới tính, Slider khoảng giá).
  * Thêm thanh toolbar công cụ: Đếm số lượng sản phẩm, Dropdown sắp xếp, Chip tag đang lọc, Phân trang.

### Bước 4: Nâng cấp Trang Chi Tiết Sản Phẩm (`/products/:id`)
* Thêm vào `src/app/features/products/product-detail/product-detail.component.html`:
  * Cụm 4 ảnh thumbnail góc chụp.
  * Nút hành động kép "Mua ngay hỏa tốc 2h".
  * Khối thước đo đặc tính lưu/tỏa hương.
  * Khối 4 bước quy trình chiết vô trùng.
  * Danh sách bình luận & đánh giá khách hàng.

### Bước 5: Chuyển đổi giao diện POS Thu Ngân (`/pos`) sang Light Mode
* Tinh chỉnh `src/app/features/pos/pos-terminal/pos-terminal.component.scss`:
  * Đổi màu nền sang kem ngà `#FCF9F4`.
  * Thẻ sản phẩm nền trắng `#FFFFFF`.
  * Thêm vạch hiển thị ml Flacon còn lại và chấm màu cảnh báo cận nắp.
  * Thêm thanh nút bấm lọc thương hiệu nhanh.

### Bước 6: Hoàn thiện Admin Dashboard (`/admin/dashboard`)
* Bổ sung khối card cảnh báo Flacon <15ml và 2 biểu đồ phân tích doanh thu.

---
*Tài liệu này được tạo tự động bởi AI Pair-Programmer để phục vụ việc rà soát và chỉnh sửa giao diện dự án AUTHENTIC Haute Parfumerie.*
