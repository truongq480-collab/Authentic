# HỆ THỐNG THIẾT KẾ & QUY CHUẨN THƯƠNG HIỆU: AUTHENTIC HAUTE PARFUMERIE
> **Nguồn trích xuất:** Stitch MCP Project `projects/17677554670789020553`  
> **Định danh thương hiệu:** AUTHENTIC Haute Parfumerie (Xưởng Chiết Decant Privé Atelier & E-commerce Boutique)  
> **Ngày trích xuất:** 15/10/2026  

---

## 1. Định Danh & Triết Lý Thẩm Mỹ Thương Hiệu

### 1.1. Câu Chuyện & Cảm Hứng Thương Hiệu
Thương hiệu mở ra một hành trình cảm thụ khứu giác thân mật, tinh tế thông qua nghệ thuật chế tác nước hoa hiếm. Được may đo riêng cho giới mộ điệu, những nhà sưu tầm sành sỏi và những người yêu thích hương thơm thủ công cao cấp, giao diện là sự giao thoa hài hòa giữa phong thái Haute Parfumerie cổ điển Paris với chủ nghĩa tối giản hiện đại.

### 1.2. Triết Lý Thẩm Mỹ Cốt Lõi
- **Tương Phản Giữa Đen Obsidian Sâu Thẳm & Ánh Hổ Phách Ấm**: Tái hiện dòng tinh chất nguyên chất, bình chiết Flacon pha lê cổ điển và ánh sáng ấm áp trong các salon mùi hương riêng tư.
- **Điểm Xuyết Ánh Vàng Champagne Kim Loại**: Tạo nên những điểm nhấn tinh xảo tựa trang sức cao cấp, sang trọng mà không phô trương.
- **Khoảng Thở Đậm Chất Tạp Chí Thời Trang (Editorial Whitespace)**: Tỷ lệ bố cục chính xác, khung viền xước siêu mảnh (hairline), và các vi tương tác xúc giác tạo cảm giác nâng niu như chạm vào chai thủy tinh quý giá và dấu sáp niêm phong thủ công.
- **Nói Không Với Màu Trắng Kỹ Thuật Số Đơn Điệu**: Sử dụng nền giấy da ấm Alabaster / Ngà voi (Ivory) mang đến chiều sâu và sự ấm cúng, loại bỏ hoàn toàn cảm giác chói lóa, lạnh lẽo của màu trắng màn hình thông thường.

---

## 2. Bảng Màu Nhận Diện & Design Tokens

### 2.1. Màu Sắc Chủ Đạo (Core Brand Colors)

| Tên Token | Mã Màu Hex | Vai Trò & Vị Trí Ứng Dụng |
| :--- | :---: | :--- |
| **Primary (Hổ Phách Ủ - Matured Amber)** | `#8C5E28` | Nút kêu gọi hành động chính (CTA), trạng thái chọn dung tích, giá tiền nổi bật, và điểm nhấn tiêu điểm. Gợi nhớ nhựa hương Labdanum, Bourbon Vanilla và chiết xuất hoàng gia. |
| **Primary Deep (Hổ Phách Đậm)** | `#704612` | Biến thể tương phản cao cho trạng thái Active/Pressed của nút bấm và viền nhấn đậm. |
| **Primary Container (Nền Hổ Phách Nhạt)** | `#FFE3C9` | Nền kem ánh hổ phách dịu nhẹ cho các khối container đang hoạt động, tem nhãn nổi bật. |
| **Secondary (Đen Than Đá - Noir Obsidian)** | `#141210` | Điểm tựa vững chắc cho kiểu chữ tương phản cao, khung viền kết cấu, thông điệp thương hiệu và Hero banner. |
| **Secondary Variant (Obsidian Đậm)** | `#181411` | Nền thanh thông báo Topbar trên cùng, chân trang Footer và nền thẻ đen cao cấp. |
| **Tertiary (Vàng Champagne)** | `#D4AF37` / `#C59948` | Điểm nhấn vi mô cao cấp, đường viền tem nhãn, ngôi sao đánh giá, viền hover và con dấu xác thực. |
| **Tertiary Light (Nhũ Vàng Sáng)** | `#E6CA85` / `#FFE088` | Ánh nhũ kim loại, chi tiết khắc laser và hiệu ứng phát sáng (halo focus). |
| **Neutral Canvas (Kem Alabaster / Ngà Voi)** | `#FBF8F3` / `#FCF9F4` | Nền vải toan tổng thể cho giao diện Light Mode, tạo cảm giác bề mặt giấy da ấm áp, sang trọng. |

### 2.2. Phân Cấp Bề Mặt & Độ Nổi (Surface Elevation)

| Cấp Độ | Token / Biến CSS | Mã Hex / RGBA | Vai Trò & Ứng Dụng Thực Tế |
| :--- | :--- | :--- | :--- |
| **Base Ground (Nền Đáy)** | `surface` | `#FCF9F4` | Nền body toàn bộ website của cửa hàng trực tuyến. |
| **Elevated Surface (Bề Mặt Nổi)** | `surface-container-lowest` | `#FFFFFF` | Nền thẻ sản phẩm, khay nổi, hộp thoại modal. |
| **Subtle Surface (Bề Mặt Phụ)** | `surface-container-low` | `#F6F3EE` | Khay phụ, nền nút lọc, sọc kẻ bảng biểu (zebra). |
| **Container Mid (Khối Trung Cấp)** | `surface-container` | `#F0EDE9` | Bề mặt thanh Sidebar, nền ô nhập liệu, menu dropdown. |
| **Container High (Khối Tương Tác)** | `surface-container-high` | `#EBE8E3` | Trạng thái hover trên danh sách, nút lọc đang kích hoạt. |
| **Container Highest (Đường Chia)** | `surface-container-highest` | `#E5E2DD` | Đường kẻ phân cách, viền ô tìm kiếm ở trạng thái nghỉ. |
| **Dim Surface Line (Viền Mảnh)** | `surface-dim` | `#DCDAD5` | Đường viền xước 1px siêu mảnh tinh tế. |

### 2.3. Màu Sắc Chữ & Kiểu Chữ (Typography Colors)

| Tên Token | Mã Màu Hex | Vị Trí Áp Dụng |
| :--- | :---: | :--- |
| **On Surface (Chữ Chính)** | `#1C1C19` / `#181411` | Tiêu đề lớn, tên chai nước hoa, số tiền và nội dung chính có độ tương phản cao. |
| **On Surface Variant (Chữ Phụ)** | `#50453A` / `#6B625B` | Tiêu đề phụ, mô tả ngắn, phụ chú nhóm hương, tên nhà chế tác. |
| **Outline (Chữ Mờ / Vô Hiệu)** | `#837568` / `#9E948A` | Mã Batch code, nhãn inactive, placeholder ô nhập liệu, mã SKU. |
| **Inverse On Surface (Chữ Sáng)** | `#F3F0EB` / `#FCF9F4` | Chữ sáng nổi bật trên nền đen Obsidian và nút Hổ Phách. |

### 2.4. Màu Sắc Trạng Thái Nghiệp Vụ (Semantic Colors)

| Trạng Thái | Mã Màu Hex | Ý Nghĩa & Vị Trí Áp Dụng |
| :--- | :---: | :--- |
| **Thành Công (Success)** | `#2E7D32` | Còn hàng trong kho, thanh toán thành công, tem niêm phong nguyên vẹn. |
| **Cảnh Báo (Warning)** | `#ED6C02` | Cảnh báo chai Flacon sắp hết (<15ml), đơn đang chờ san chiết. |
| **Lỗi / Khẩn Cấp (Error)** | `#BA1A1A` / `#93000A` | Chai Flacon cạn (<5ml), lỗi nhập liệu, đơn bị hủy. |
| **Thông Tin (Info)** | `#0288D1` | Trạng thái giao hàng, đồng bộ dữ liệu, ghi chú hệ thống. |

---

## 3. Hệ Thống Kiểu Chữ (Typography System)

### 3.1. Cặp Phông Chữ Nhận Diện (Font Pairing)
- **Tiêu Đề & Thương Hiệu (Serif)**: `'Playfair Display', Georgia, serif`  
  Truyền tải sự kế thừa di sản, tay nghề thủ công bậc thầy và đẳng cấp xa xỉ. Biến thể in nghiêng (*Italic*) được dùng chọn lọc cho các họ hương thơm (ví dụ: *Extrait de Parfum*, *Bois Oriental*) và lời tự sự thương hiệu.
- **Thân Bài & Giao Diện Thao Tác (Sans-Serif)**: `'Plus Jakarta Sans', -apple-system, sans-serif`  
  Đảm bảo khả năng đọc tức thì, sắc nét cho các tầng hương (Đầu, Giữa, Cuối), phân loại dung tích chiết (2ml, 5ml, 10ml, 20ml, Fullbox), giá tiền và hóa đơn POS.
- **Xử Lý Tiếng Việt Chuyên Biệt**: Tích hợp quy tắc CSS `word-break: keep-all` nhằm ngăn chặn hiện tượng rớt chữ hoặc ngắt dòng đơn lẻ vụn vặt.

### 3.2. Bảng Phân Cấp Kích Thước Kiểu Chữ (Type Scale Hierarchy)

| Tên Token | Phông Chữ | Cỡ Chữ | Trọng Số (Weight) | Chiều Cao Dòng | Khoảng Cách Chữ (Tracking) | Dạng Chữ |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| `headline-display` | Playfair Display | **56px** | 500 (Medium) | 64px | -0.02em | Bình thường |
| `headline-display-mobile` | Playfair Display | **36px** | 500 (Medium) | 44px | -0.01em | Bình thường |
| `headline-lg` | Playfair Display | **40px** | 400 (Regular) | 48px | -0.01em | Bình thường |
| `headline-lg-mobile` | Playfair Display | **28px** | 400 (Regular) | 36px | Tự động | Bình thường |
| `headline-md` | Playfair Display | **28px** | 500 (Medium) | 36px | Tự động | Bình thường |
| `headline-sm` | Playfair Display | **20px** | 600 (SemiBold) | 28px | Tự động | Bình thường |
| `title-lg` | Plus Jakarta Sans | **18px** | 600 (SemiBold) | 26px | +0.01em | Bình thường |
| `body-lg` | Plus Jakarta Sans | **16px** | 400 (Regular) | 26px | Tự động | Bình thường |
| `body-md` | Plus Jakarta Sans | **14px** | 400 (Regular) | 22px | Tự động | Bình thường |
| `label-caps` | Plus Jakarta Sans | **11px** | 600 (SemiBold) | 16px | **+0.15em** | **IN HOA** |
| `label-md` | Plus Jakarta Sans | **13px** | 500 (Medium) | 18px | Tự động | Bình thường |
| `label-sm` | Plus Jakarta Sans | **11px** | 500 (Medium) | 16px | Tự động | Bình thường |

---

## 4. Bố Cục (Layout) & Quy Tắc Khoảng Cách (Spacing)

### 4.1. Hệ Thống Lưới Linh Hoạt (Responsive Fluid Grid)
- **Màn hình Desktop (12 cột, max-width 1360px – 1440px)**:
  - Số cột: 12 cột.
  - Rãnh giữa các cột (Gutter): `1.5rem` (`24px`).
  - Lề ngoài trang (Margin): `3rem` (`48px`).
  - Ưu tiên bố cục bất đối xứng nghệ thuật (ví dụ: cột nội dung sản phẩm dạng sticky 5 cột kết hợp khối hình ảnh xen kẽ 7 cột).
- **Màn hình Tablet (8 cột, 768px – 1024px)**:
  - Số cột: 8 cột.
  - Rãnh giữa các cột: `1.5rem` (`24px`).
  - Lề ngoài trang: `2rem` (`32px`).
  - Lưới sản phẩm co giãn về dạng 2 hoặc 3 cột.
- **Màn hình Mobile (4 cột, < 768px)**:
  - Số cột: 4 cột.
  - Rãnh giữa các cột: `1rem` (`16px`).
  - Lề ngoài trang: `1.25rem` (`20px`).
  - Khay trượt dạng Bottom-sheet hỗ trợ thao tác chọn dung tích và thêm giỏ hàng trong tầm với của ngón cái.

### 4.2. Thang Đo Khoảng Cách Modular

```scss
$space-xs:     0.25rem; // 4px  - Khoảng đệm micro, khoảng hở icon và tem nhãn
$space-sm:     0.5rem;  // 8px  - Khoảng hở nhỏ giữa các nút bấm, khoảng đệm thẻ
$space-md:     1rem;    // 16px - Đệm trong tiêu chuẩn của thẻ card, ô nhập liệu
$space-lg:     1.5rem;  // 24px - Rãnh cột lưới, khoảng cách giữa các thẻ sản phẩm
$space-xl:     2.5rem;  // 40px - Khoảng cách phân chia giữa các khối nội dung lớn
$space-2xl:    3.75rem; // 60px - Khoảng đệm phân cách các tính năng nổi bật
$space-3xl:    5rem;    // 80px - Khoảng thở sang trọng mô phỏng tạp chí cao cấp
```

---

## 5. Độ Nổi Khối, Quầng Sáng & Hình Khối (Shapes & Elevation)

### 5.1. Triết Lý Hình Khối Sắc Nét (Razor-Cut Geometry)
- **Góc Cạnh Vuông Vức Chuẩn Kiến Trúc (`roundedness: 0` / Góc 90°)**: Lấy cảm hứng từ những vết cắt sắc sảo trên nắp chai pha lê, gương vát cạnh và hộp quà sang trọng.
- **Thẻ Card, Hộp Thoại và Khung Hình**: Duy trì góc vuông 90 độ dứt khoát nhằm thể hiện sự trường tồn và tính kỷ luật kiến trúc.
- **Ngoại Lệ Cho Chi Tiết Vi Mô (`border-radius: 9999px`)**: Chỉ áp dụng bo tròn tuyệt đối cho chấm màu nốt hương, huy hiệu tròn, avatar người dùng và các nút ghim icon nhỏ (như nút yêu thích).
- **Đường Kẻ Viền (Dividers & Borders)**: Đường hairline 1px đồng nhất giữ cho các khối nội dung luôn thanh thoát và ngăn nắp.

### 5.2. Chiều Sâu & Quầng Sáng Phát Quang (Halos & Elevation)
Thiết kế loại bỏ hoàn toàn các bóng đổ đen nặng nề, thay vào đó sử dụng sự phân tầng sắc thái và quầng sáng nhẹ nhàng:

- **Bề Mặt Phẳng & Viền Tinh Xảo**: Mặt nền `#FCF9F4`, các thẻ nổi ngồi trên nền trắng `#FFFFFF` với viền siêu mỏng: `1px solid rgba(20, 18, 16, 0.08)`.
- **Quầng Sáng Hổ Phách & Champagne (Halos Glow)**: Các thành phần tương tác khi hover phát ra vầng sáng ấm áp:
  ```css
  box-shadow: 0px 12px 32px -4px rgba(140, 94, 40, 0.12);
  ```
- **Ngăn Kéo Giỏ Hàng & Modal Nổi**: Sử dụng bóng đổ định hướng kết hợp lớp phủ mờ tinh thể thủy tinh:
  ```css
  box-shadow: 0px 20px 48px -8px rgba(20, 18, 16, 0.12);
  backdrop-filter: blur(6px);
  background: rgba(20, 18, 16, 0.45);
  ```
- **Kính Mờ Header Dính (Glassmorphism)**: Thanh menu điều hướng ghim trên đỉnh sử dụng hiệu ứng kính mờ thanh lịch:
  ```css
  background: rgba(251, 248, 243, 0.88);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid rgba(197, 153, 72, 0.25);
  ```

---

## 6. Quy Chuẩn Thành Phần Giao Diện (Components)

### 6.1. Nút Bấm (Buttons)
- **Nút Bấm Chính (Primary)**: Nền đen Noir Obsidian (`#141210`), chữ kem ngà voi (`#FBF8F3`), góc vuông vức, chữ in hoa `label-caps` (khoảng cách chữ `0.15em`). Khi hover chuyển đổi êm ái sang màu Hổ Phách (`#8C5E28`) kèm quầng sáng vàng.
- **Nút Viền Phụ (Secondary / Outline)**: Viền mảnh 1px màu Obsidian hoặc Vàng Champagne (`rgba(212, 175, 55, 0.6)`), nền trong suốt, chữ đen. Khi hover nền chuyển sang `#F3EDE2`.
- **Nút Dạng Văn Bản (Text Link CTA)**: Chữ Serif có đường gạch chân cố định 1px cách chân chữ 4px, đổi sang màu hổ phách khi hover.

### 6.2. Tem Nhãn & Huy Hiệu (Badges & Tags)
- **Hình Khối**: Dạng chữ nhật sắc sảo với padding `4px 8px`.
- **Tem 100% Chính Hãng (Authentic)**: Nền vàng champagne bán trong suốt (`rgba(212, 175, 55, 0.1)`), viền xước `rgba(212, 175, 55, 0.4)`, chữ màu `#8C5E28`.
- **Tem Nước Hoa Chiết 10ml (Decant)**: Viền đen `#141210`, nền kem ngà voi, chữ đen.
- **Tem Niche / Bestseller**: Nền đen Obsidian nguyên khối `#141210`, chữ trắng sáng, đặt trang nhã ở góc trên bên trái của ảnh sản phẩm.

### 6.3. Thẻ Sản Phẩm (Product Card)
- **Tỷ Lệ Ảnh**: Tỷ lệ chân dung 3:4 chuẩn mực catalog nước hoa quốc tế với nền đá/kem trung tính.
- **Vi Tương Tác Hover**: Phóng to ảnh nhẹ nhàng (`scale: 1.02`), đồng thời khay thao tác nhanh "Thêm vào giỏ" trượt nhẹ từ cạnh dưới lên.
- **Tóm Tắt Tầng Hương**: Hiển thị nốt hương chính (ví dụ: *Hương chính: Hoa nghệ tây, Hạnh nhân đắng, Gỗ tuyết tùng*) bằng chữ `label-sm` thanh mảnh bên dưới tên sản phẩm.
- **Hiển Thị Giá Kép**: So sánh trực tiếp giá bán chai chiết (ví dụ: *Chiết 10ml: 850.000₫*) và giá chai nguyên seal (ví dụ: *Chai gốc: 8.900.000₫*).

### 6.4. Bộ Chọn Dung Tích Nước Hoa Chiết (Volume Selector)
- Cụm nút bấm phân đoạn tuyến tính: `Chiết 2ml (Vial)`, `Chiết 5ml (Travel)`, `Chiết 10ml (Signature Best-Seller)`, `Chiết 20ml (Long-term)`, `Chai Gốc Fullbox`.
- **Trạng Thái Nghỉ**: Viền mảnh `1px solid rgba(20, 18, 16, 0.12)`, nền trong suốt, chữ đen.
- **Trạng Thái Chọn (Active)**: Viền đen `#141210`, nền đen `#141210`, chữ kem sáng `#FBF8F3`, điểm xuyết chấm vàng kim loại nhỏ.

### 6.5. Bộ Lọc Chuyên Sâu (Filter Controls)
- Bộ lọc dạng Accordion gập mở với tiêu đề phông `Playfair Display`.
- Ô Checkbox: Hình vuông sắc cạnh (`16x16px`) viền 1px; khi tick chọn sẽ đổ đầy màu đen Obsidian và hiển thị icon check màu Hổ Phách.
- Nút Lọc Nhóm Hương Dạng Sensory Pills: Các nút bấm dạng viên con nhộng tương tác (Gỗ / Woody, Hoa / Floral, Phương Đông / Oriental) tự động đổi sang màu Hổ Phách khi được kích hoạt.

---

## 7. Danh Mục 26 Màn Hình Stitch & Ánh Xạ Tuyến Đường Angular

| Mã Màn Hình Stitch | Tiêu Đề Màn Hình Stitch | Tuyến Đường (Route) | Mục Tiêu Nghiệp Vụ & Thành Phần Chính |
| :--- | :--- | :--- | :--- |
| `f15e6d7ea8d9470da4884bc50aadf21a` | Trang Chủ - L'Élixir Haute Parfumerie | `/home` & `/` | Cổng thương hiệu chính, Hero chai nước hoa phát sáng, 4 danh mục nổi bật, mạng lưới nhà hương, cam kết phòng Lab vô trùng, cảm nhận khách hàng. |
| `fbc7c7bdc2364d12ae65aeead75a301a` | Trang Chủ Chuyên Biệt Nước Hoa Chiết - Decant Privé Atelier | `/decant` | Chuyên trang xưởng chiết, phân loại 4 bậc dung tích chiết (2ml/5ml/10ml/20ml), bộ chọn size trực tiếp trên card, hộp quà Discovery Coffret. |
| `3355dc7c6ae24fb6864cfced97eb18e9` | Danh Sách Nước Hoa & Bộ Lọc Chuyên Sâu | `/products` | Bố cục 2 cột với Sidebar lọc đa chiều (Hãng, Nhóm hương, Slider giá, Dung tích), tag lọc đang chọn, dropdown sắp xếp, phân trang. |
| `538536999d604569bc987dd4280f5070` | Chi Tiết Sản Phẩm - Baccarat Rouge 540 Extrait | `/products/:id` | Gallery ảnh chi tiết, bộ chọn dung tích động, banner hoàn tiền 100% khi lên fullbox, kim tự tháp 3 tầng hương, thước đo lưu/tỏa hương, 4 bước chiết vô trùng. |
| `5240fb47f78c4392bdc4bb2c9080bce4` | Giỏ Hàng & Thanh Toán - L'Élixir Haute Parfumerie | `/cart` & `/checkout` | Thanh tiến trình nhận quà Free Ship, ô nhập mã giảm giá VIP, form thông tin giao nhận, cổng thanh toán VietQR động 24/7. |
| `3b4369f05f994161ab12bc2cc28f720e` | Giao Diện Máy POS Bán Hàng & San Chiết | `/pos` | Máy POS màn hình cảm ứng thu ngân, nhận diện súng quét mã vạch toàn cục, chấm màu cảnh báo dung tích Flacon, giữ đơn tạm, in nhiệt K80. |
| `50b05a1448ce4f88bb8fd8fa21cd396a` | Tổng Quan Hoạt Động & Cảnh Báo Kho Chiết | `/admin/dashboard` | Thẻ KPI phân tích doanh thu, cảnh báo nguy cấp chai gốc sắp cạn (<15ml), biểu đồ xu hướng chiết, tỷ trọng doanh thu. |
| `ed87d2fa02ca4930bc0cd4a9f4aba716` | Quản Lý Đơn Hàng & Trạm San Chiết Vật Lý | `/admin/orders` | Cầu nối phòng Lab, hiển thị Batch Code chai gốc, trừ kho ml chính xác kèm 1.5% hao hụt bay hơi, in tem vô trùng và xác nhận chiết. |
| `f2d26a93ee95442db9a583e4180c41f7` | Quản Lý Sản Phẩm & Biến Thể San Chiết | `/admin/products` | Cấu hình công thức Dynamic ML Multiplier (hệ số 2ml, 5ml, 10ml, 20ml), quản lý tồn kho Flacon, ma trận giá chiết thời gian thực. |
| `c6c3e5e7be9b4aec97c4620601346231` | Header Component Độc Lập | Shared Layout | Thanh điều hướng Master 3 tầng: Topbar cam kết, Hàng giữa logo/search/cart/user, Hàng dưới menu chuyên mục. |
| `00858cc75d584a37a5872e9089aac3dc` | Footer Component Độc Lập | Shared Layout | Chân trang Master 4 tầng: 4 trụ cột niềm tin, Newsletter VIP 15%, 4 cột thông tin boutique, Bản quyền & cổng thanh toán. |
| `160b697e638b4fa58b7a6e53a540b965` | Modal Đăng Nhập & Header Khách Vãng Lai | Shared Header | Trạng thái Header cho khách chưa đăng nhập và Modal đăng nhập sang trọng. |
| `690c1505637e4e5ab73cde0f3acd7d16` | Lịch Sử & Theo Dõi Đơn Hàng | `/account/orders` | Theo dõi tiến trình đơn hàng và lịch sử các chai chiết đã mua. |
| `26ed8b2fa68e4547a46ee440dc0a3b7c` | Ưu Đãi & Voucher Của Tôi | `/account/vouchers`| Kho voucher cá nhân hóa, mã giảm giá đặc quyền thành viên VIP. |
| `3a1d61d4abac42b9b2744488a81203d0` | Danh Sách Yêu Thích | `/account/wishlist`| Danh sách những mùi hương khách hàng lưu lại để trải nghiệm. |
| `a5f9d71b0ca54b7abb6e062e9281d454` | Tủ Hương Cá Nhân (Wardrobe) | `/account/wardrobe`| Quản lý tủ nước hoa cá nhân, phân loại mùi hương theo mùa và tâm trạng. |
| `ccd110e0cee240a5af8720ddc53fcf7f` | Sổ Địa Chỉ Nhận Hàng | `/account/addresses`| Quản lý danh sách địa chỉ nhận hàng giao hỏa tốc. |
| `45736e08ef8b4f94965be57cce9e0db1` | Trang Cá Nhân & Quản Lý Đơn Hàng | `/account/profile` | Quản lý thông tin cá nhân và hạng thành viên VIP Gold. |
| `2ff6c221be3e48c8a4ab9725b5924f01` | Thương Hiệu & Các Nhà Hương Danh Tiếng | `/brands` | Giới thiệu các nhà hương lừng danh thế giới (Creed, MFK, Roja, Le Labo...). |
| `5fc71d40990141ee8ebca948b02d992c` | Kiến Thức Mùi Hương & Blog Chuyên Gia | `/blog` | Tạp chí mùi hương, kiến thức nốt hương và hướng dẫn bảo quản nước hoa chiết. |
| `430290b82e4d4e8ebf90a2f0abf65237` | Chương Trình Khuyến Mãi & Đặc Quyền | `/promotions` | Các chương trình Private Sale, chính sách hoàn tiền 100% Decant Offset. |
| `78316dea5d08427d92a6137cae36a76b` | Quản Lý Danh Mục, Thương Hiệu & Nốt Hương | `/admin/categories` | Quản trị viên phân loại thương hiệu, nhóm hương và nốt hương. |
| `40ca7140efa347ae94098155840150b3` | Quản Lý Khuyến Mãi & Voucher Admin | `/admin/promotions` | Cấu hình mã voucher, giảm giá theo % hoặc VNĐ, voucher khách VIP. |
| `049a90d9d63e47ce80d9f29e578153ee` | Quản Lý Khách Hàng VIP & Gu Mùi Hương CRM | `/admin/customers` | Hồ sơ khách hàng thượng lưu, phân tích gu mùi hương và lịch sử mua sắm. |
| `607656d23a5347f583f0e9d8817dec70` | Quản Lý Bài Viết & Blog CMS | `/admin/blog` | Biên tập bài viết chia sẻ kiến thức khứu giác và tin tức boutique. |
| `47affc6cb5504924b79c829aec18bbb3` | Cài Đặt Hệ Thống & Cấu Hình Phí Ship | `/admin/settings` | Cấu hình phí ship hỏa tốc 2h, ngưỡng miễn phí vận chuyển và kết nối POS. |
