# Mô tả cấu trúc cơ sở dữ liệu ERD (19 bảng)

Tài liệu mô tả từng bảng và từng trường dữ liệu theo sơ đồ ERD đã chỉnh sửa. Kiểu dữ liệu theo MySQL/MariaDB. Tên bảng giữ nguyên như trên sơ đồ (bảng `volume` có thể đổi thành `product_variant` nếu muốn rõ nghĩa hơn).

**Ký hiệu:** PK = khóa chính, FK = khóa ngoại, UQ = duy nhất, NN = không được null.

## 1. Nhóm người dùng

### 1.1. user

Lưu tài khoản của khách hàng và quản trị viên.

| Cột | Kiểu | Ràng buộc | Mô tả |
| --- | --- | --- | --- |
| id | BIGINT | PK, tự tăng | Mã người dùng |
| full\_name | VARCHAR(100) | NN | Họ và tên |
| email | VARCHAR(150) | NN, UQ | Email đăng nhập |
| password\_hash | VARCHAR(255) | NN | Mật khẩu đã băm (bcrypt/argon2), không lưu mật khẩu thô |
| phone | VARCHAR(20) |  | Số điện thoại |
| role | ENUM('ADMIN','CUSTOMER') | NN, mặc định CUSTOMER | Phân quyền |
| is\_active | BOOLEAN | NN, mặc định 1 | Tài khoản còn hoạt động hay bị khóa |
| created\_at | DATETIME | NN | Ngày tạo |
| updated\_at | DATETIME | NN | Ngày cập nhật gần nhất |

### 1.2. shipping\_address

Sổ địa chỉ nhận hàng của người dùng. Quan hệ: 1 user có nhiều địa chỉ.

| Cột | Kiểu | Ràng buộc | Mô tả |
| --- | --- | --- | --- |
| id | BIGINT | PK | Mã địa chỉ |
| user\_id | BIGINT | FK → user.id, NN | Chủ sở hữu địa chỉ |
| receiver\_name | VARCHAR(100) | NN | Tên người nhận |
| receiver\_phone | VARCHAR(20) | NN | Số điện thoại người nhận |
| receiver\_address | VARCHAR(255) | NN | Địa chỉ đầy đủ |
| is\_default | BOOLEAN | NN, mặc định 0 | Địa chỉ mặc định khi đặt hàng |

### 1.3. favorites

Danh sách sản phẩm yêu thích. Là bảng nối nhiều-nhiều giữa user và product.

| Cột | Kiểu | Ràng buộc | Mô tả |
| --- | --- | --- | --- |
| id | BIGINT | PK | Mã bản ghi |
| user\_id | BIGINT | FK → user.id, NN | Người yêu thích |
| product\_id | BIGINT | FK → product.id, NN | Sản phẩm được yêu thích |
| created\_at | DATETIME | NN | Thời điểm thêm |

Ràng buộc: UQ(user\_id, product\_id) để một người không thêm trùng một sản phẩm.

### 1.4. cart

Giỏ hàng lưu trên máy chủ theo từng người dùng.

| Cột | Kiểu | Ràng buộc | Mô tả |
| --- | --- | --- | --- |
| id | BIGINT | PK | Mã dòng giỏ hàng |
| user\_id | BIGINT | FK → user.id, NN | Chủ giỏ hàng |
| volume\_id | BIGINT | FK → volume.id, NN | Dung tích (biến thể) được thêm vào giỏ |
| quantity | INT | NN, CHECK ≥ 1 | Số lượng |
| created\_at | DATETIME | NN | Thời điểm thêm |

Ràng buộc: UQ(user\_id, volume\_id). Thêm cùng biến thể lần nữa thì tăng quantity, không tạo dòng mới.

## 2. Nhóm sản phẩm

### 2.1. brands

Thương hiệu nước hoa.

| Cột | Kiểu | Ràng buộc | Mô tả |
| --- | --- | --- | --- |
| id | BIGINT | PK | Mã thương hiệu |
| name | VARCHAR(100) | NN, UQ | Tên thương hiệu |
| country | VARCHAR(100) |  | Quốc gia xuất xứ |
| logo | VARCHAR(255) |  | Đường dẫn ảnh logo |
| is\_active | BOOLEAN | NN, mặc định 1 | Còn hiển thị hay không |

### 2.2. categories

Danh mục sản phẩm.

| Cột | Kiểu | Ràng buộc | Mô tả |
| --- | --- | --- | --- |
| id | BIGINT | PK | Mã danh mục |
| name | VARCHAR(100) | NN | Tên danh mục |
| slug | VARCHAR(120) | NN, UQ | Chuỗi dùng trên URL |
| is\_active | BOOLEAN | NN, mặc định 1 | Còn hiển thị hay không |

### 2.3. product

Thông tin chung của một mẫu nước hoa. Giá và tồn kho nằm ở bảng volume.

| Cột | Kiểu | Ràng buộc | Mô tả |
| --- | --- | --- | --- |
| id | BIGINT | PK | Mã sản phẩm |
| brand\_id | BIGINT | FK → brands.id, NN | Thương hiệu |
| category\_id | BIGINT | FK → categories.id, NN | Danh mục |
| name | VARCHAR(200) | NN | Tên sản phẩm |
| gender | ENUM('MALE','FEMALE','UNISEX') | NN | Đối tượng sử dụng |
| description | TEXT |  | Mô tả chi tiết |
| concentration | VARCHAR(50) |  | Nồng độ tinh dầu (EDT, EDP, Parfum, Extrait...) |
| slug | VARCHAR(220) | NN, UQ | Chuỗi dùng trên URL |
| is\_hot | BOOLEAN | NN, mặc định 0 | Đánh dấu sản phẩm nổi bật |
| is\_active | BOOLEAN | NN, mặc định 1 | Còn bán hay không |
| created\_at | DATETIME | NN | Ngày tạo |
| updated\_at | DATETIME | NN | Ngày cập nhật |

### 2.4. product\_image

Ảnh của sản phẩm. Quan hệ: 1 product có nhiều ảnh.

| Cột | Kiểu | Ràng buộc | Mô tả |
| --- | --- | --- | --- |
| id | BIGINT | PK | Mã ảnh |
| product\_id | BIGINT | FK → product.id, NN | Sản phẩm sở hữu ảnh |
| link | VARCHAR(255) | NN | Đường dẫn ảnh |
| is\_primary | BOOLEAN | NN, mặc định 0 | Ảnh đại diện chính |
| sort\_order | INT | NN, mặc định 0 | Thứ tự hiển thị |

### 2.5. volume

Biến thể theo dung tích của sản phẩm. Mỗi biến thể có giá và tồn kho riêng.

| Cột | Kiểu | Ràng buộc | Mô tả |
| --- | --- | --- | --- |
| id | BIGINT | PK | Mã biến thể |
| product\_id | BIGINT | FK → product.id, NN | Sản phẩm |
| volume\_ml | INT | NN, CHECK > 0 | Dung tích tính bằng ml (10, 50, 100...) |
| price | DECIMAL(12,2) | NN, CHECK ≥ 0 | Giá bán hiện tại |
| stock | INT | NN, CHECK ≥ 0 | Số lượng tồn kho |
| sku | VARCHAR(50) | NN, UQ | Mã hàng / mã vạch |
| is\_active | BOOLEAN | NN, mặc định 1 | Còn bán biến thể này hay không |

Ràng buộc: UQ(product\_id, volume\_ml).

### 2.6. fragrance

Danh mục các nốt hương (hoa hồng, gỗ tuyết tùng, hổ phách...).

| Cột | Kiểu | Ràng buộc | Mô tả |
| --- | --- | --- | --- |
| id | BIGINT | PK | Mã nốt hương |
| name | VARCHAR(100) | NN, UQ | Tên nốt hương |
| is\_active | BOOLEAN | NN, mặc định 1 | Còn sử dụng hay không |
| fragrance\_group\_id | BIGINT | FK → fragrance\_group.id, NN | Nhóm hương mà nốt hương thuộc về |

### 2.7. fragrance\_group

Nhóm hương tổng quát (Woody, Floral, Citrus, Oriental, Fresh...) dùng cho bộ lọc trên website. Một nhóm có nhiều nốt hương (`fragrance`); nhóm của một sản phẩm được suy ra qua `product_fragrance` → `fragrance`.

| Cột | Kiểu | Ràng buộc | Mô tả |
| --- | --- | --- | --- |
| id | BIGINT | PK | Mã nhóm hương |
| name | VARCHAR(100) | NN, UQ | Tên nhóm (Woody, Floral, Citrus...) |
| is\_active | BOOLEAN | NN, mặc định 1 | Còn hiển thị trong bộ lọc hay không |
| slug | VARCHAR(120) | NN, UQ | Chuỗi dùng trên URL bộ lọc, ví dụ ?group=woody |

Truy vấn lọc sản phẩm theo nhóm hương:

```sql
SELECT DISTINCT p.*
FROM product p
JOIN product_fragrance pf ON pf.product_id = p.id
JOIN fragrance f ON f.id = pf.fragrance_id
WHERE f.fragrance_group_id = :fragrance_group_id
  AND p.is_active = 1;
```

Đặt index cho `fragrance.fragrance_group_id`. Lọc nhiều nhóm cùng lúc thì đổi điều kiện thành `f.fragrance_group_id IN (...)`. Muốn chỉ tính nhóm hương chủ đạo thì thêm điều kiện `pf.scent_layer = 'BASE'` (hoặc tầng bạn chọn).

### 2.8. product\_fragrance

Bảng nối nhiều-nhiều giữa product và fragrance, có phân tầng hương.

| Cột | Kiểu | Ràng buộc | Mô tả |
| --- | --- | --- | --- |
| id | BIGINT | PK | Mã bản ghi |
| product\_id | BIGINT | FK → product.id, NN | Sản phẩm |
| fragrance\_id | BIGINT | FK → fragrance.id, NN | Nốt hương |
| scent\_layer | ENUM('TOP','HEART','BASE') | NN | Tầng hương: đầu, giữa, cuối |

Ràng buộc: UQ(product\_id, fragrance\_id, scent\_layer).

## 3. Nhóm đơn hàng và thanh toán

### 3.1. payment\_methods

Các phương thức thanh toán, có thể bật/tắt từ trang quản trị.

| Cột | Kiểu | Ràng buộc | Mô tả |
| --- | --- | --- | --- |
| id | BIGINT | PK | Mã phương thức |
| name | VARCHAR(100) | NN, UQ | Tên (COD, VietQR, Momo, VNPay...) |
| is\_active | BOOLEAN | NN, mặc định 1 | Đang cho phép sử dụng |

### 3.2. vouchers

Mã giảm giá.

| Cột | Kiểu | Ràng buộc | Mô tả |
| --- | --- | --- | --- |
| id | BIGINT | PK | Mã voucher (khóa) |
| code | VARCHAR(50) | NN, UQ | Mã khách nhập |
| discount\_type | ENUM('PERCENT','FIXED') | NN | Giảm theo phần trăm hoặc số tiền cố định |
| discount\_value | DECIMAL(12,2) | NN, CHECK > 0 | Giá trị giảm |
| min\_order\_value | DECIMAL(12,2) | NN, mặc định 0 | Giá trị đơn tối thiểu để áp dụng |
| max\_discount | DECIMAL(12,2) |  | Mức giảm tối đa (dùng cho loại PERCENT) |
| usage\_limit | INT |  | Tổng số lượt dùng cho phép |
| used\_count | INT | NN, mặc định 0 | Số lượt đã dùng |
| start\_date | DATETIME | NN | Ngày bắt đầu hiệu lực |
| expiry\_date | DATETIME | NN | Ngày hết hạn |
| is\_active | BOOLEAN | NN, mặc định 1 | Đang bật hay tắt |
| description | VARCHAR(255) |  | Mô tả chương trình |

### 3.3. orders

Đơn hàng. Các cột thông tin người nhận là bản sao (snapshot) tại thời điểm đặt, để đổi địa chỉ sau này không làm thay đổi đơn cũ.

| Cột | Kiểu | Ràng buộc | Mô tả |
| --- | --- | --- | --- |
| id | BIGINT | PK | Mã đơn (khóa) |
| order\_code | VARCHAR(30) | NN, UQ | Mã đơn hiển thị cho khách, ví dụ AUT-20261029-001 |
| user\_id | BIGINT | FK → user.id, NN | Người đặt |
| voucher\_id | BIGINT | FK → vouchers.id | Voucher đã dùng (có thể trống) |
| payment\_method\_id | BIGINT | FK → payment\_methods.id, NN | Phương thức thanh toán |
| status | ENUM('PENDING','CONFIRMED','SHIPPING','COMPLETED','CANCELLED') | NN | Trạng thái đơn |
| payment\_status | ENUM('UNPAID','PAID','REFUNDED') | NN | Trạng thái thanh toán |
| receiver\_name | VARCHAR(100) | NN | Tên người nhận |
| receiver\_phone | VARCHAR(20) | NN | Số điện thoại người nhận |
| receiver\_address | VARCHAR(255) | NN | Địa chỉ giao hàng |
| note | VARCHAR(500) |  | Ghi chú của khách |
| subtotal | DECIMAL(12,2) | NN | Tổng tiền hàng trước giảm giá |
| discount\_amount | DECIMAL(12,2) | NN, mặc định 0 | Số tiền được giảm |
| shipping\_fee | DECIMAL(12,2) | NN, mặc định 0 | Phí vận chuyển |
| total\_amount | DECIMAL(12,2) | NN | Tổng thanh toán = subtotal − discount\_amount + shipping\_fee |
| cancel\_reason | VARCHAR(255) |  | Lý do hủy (chỉ có khi CANCELLED) |
| created\_at | DATETIME | NN | Ngày đặt |
| updated\_at | DATETIME | NN | Ngày cập nhật |

### 3.4. order\_details

Các dòng sản phẩm trong đơn. Các cột `price_at_purchase`, `volume_ml`, `product_name`, `image` là snapshot, giữ nguyên lịch sử dù sản phẩm sau này đổi giá hoặc đổi tên.

| Cột | Kiểu | Ràng buộc | Mô tả |
| --- | --- | --- | --- |
| id | BIGINT | PK | Mã dòng chi tiết |
| order\_id | BIGINT | FK → orders.id, NN | Đơn hàng |
| volume\_id | BIGINT | FK → volume.id, NN | Biến thể đã mua |
| quantity | INT | NN, CHECK ≥ 1 | Số lượng |
| price\_at\_purchase | DECIMAL(12,2) | NN | Đơn giá tại thời điểm mua |
| volume\_ml | INT | NN | Dung tích tại thời điểm mua |
| product\_name | VARCHAR(200) | NN | Tên sản phẩm tại thời điểm mua |
| image | VARCHAR(255) |  | Ảnh sản phẩm tại thời điểm mua |

### 3.5. reviews

Đánh giá của khách. Gắn với `order_details` nên chỉ người đã mua mới đánh giá được.

| Cột | Kiểu | Ràng buộc | Mô tả |
| --- | --- | --- | --- |
| id | BIGINT | PK | Mã đánh giá |
| user\_id | BIGINT | FK → user.id, NN | Người đánh giá |
| order\_details\_id | BIGINT | FK → order\_details.id, NN, UQ | Dòng đơn hàng được đánh giá (mỗi dòng đánh giá 1 lần) |
| rating | TINYINT | NN, CHECK 1 đến 5 | Số sao |
| comment | TEXT |  | Nội dung nhận xét |
| is\_active | BOOLEAN | NN, mặc định 1 | Hiển thị hay đã bị ẩn |
| created\_at | DATETIME | NN | Ngày đánh giá |
| updated\_at | DATETIME | NN | Ngày chỉnh sửa |

Gợi ý: chỉ cho tạo review khi `orders.status = 'COMPLETED'`. Có thể thêm cột `product_id` (FK) nếu muốn truy vấn review theo sản phẩm nhanh hơn.

### 3.6. review\_image

Ảnh phản hồi thực tế mà khách đính kèm khi đánh giá. Quan hệ: 1 review có nhiều ảnh, giống cách `product_image` gắn với `product`.

| Cột | Kiểu | Ràng buộc | Mô tả |
| --- | --- | --- | --- |
| id | BIGINT | PK | Mã ảnh |
| reviews\_id | BIGINT | FK → reviews.id, NN, ON DELETE CASCADE | Đánh giá chứa ảnh (tên cột trên sơ đồ) |
| link | VARCHAR(255) | NN | Đường dẫn ảnh |
| sort\_order | INT | NN, mặc định 0 | Thứ tự hiển thị |

Lưu ý: trên sơ đồ cột khóa ngoại tên là `reviews_id`; nên đổi thành `review_id` cho thống nhất với `user_id`, `product_id`. Số ảnh tối đa mỗi review (ví dụ 5) và định dạng, dung lượng file kiểm tra ở tầng ứng dụng. Bảng chỉ lưu đường dẫn, file ảnh để ở nơi lưu trữ riêng. Khi ẩn review (`is_active = 0`) thì ảnh cũng ẩn theo.

Dung tích khách đã mua không cần thêm cột vào `reviews`: lấy từ `order_details.volume_ml` qua `order_details_id`.

## 4. Nhóm nội dung

### 4.1. news

Bài viết, tin tức.

| Cột | Kiểu | Ràng buộc | Mô tả |
| --- | --- | --- | --- |
| id | BIGINT | PK | Mã bài viết |
| title | VARCHAR(255) | NN | Tiêu đề |
| summary | VARCHAR(500) |  | Tóm tắt |
| content | LONGTEXT | NN | Nội dung đầy đủ |
| image | VARCHAR(255) |  | Ảnh đại diện |
| slug | VARCHAR(280) | NN, UQ | Chuỗi dùng trên URL |
| is\_active | BOOLEAN | NN, mặc định 1 | Đang hiển thị hay đã ẩn |
| created\_at | DATETIME | NN | Ngày đăng |
| updated\_at | DATETIME | NN | Ngày cập nhật |

## 5. Tổng hợp quan hệ giữa các bảng

| Bảng cha (1) | Bảng con (n) | Ý nghĩa |
| --- | --- | --- |
| user | shipping\_address | Một người có nhiều địa chỉ |
| user | favorites, cart, orders, reviews | Một người có nhiều yêu thích, dòng giỏ hàng, đơn hàng, đánh giá |
| brands | product | Một thương hiệu có nhiều sản phẩm |
| categories | product | Một danh mục có nhiều sản phẩm |
| product | product\_image, volume, favorites, product\_fragrance | Một sản phẩm có nhiều ảnh, biến thể, lượt yêu thích, nốt hương |
| fragrance | product\_fragrance | Một nốt hương dùng cho nhiều sản phẩm |
| volume | cart, order\_details | Một biến thể xuất hiện trong nhiều giỏ hàng và đơn hàng |
| payment\_methods | orders | Một phương thức dùng cho nhiều đơn |
| vouchers | orders | Một voucher dùng cho nhiều đơn |
| orders | order\_details | Một đơn có nhiều dòng chi tiết |
| order\_details | reviews | Một dòng chi tiết có tối đa một đánh giá |
| reviews | review\_image | Một đánh giá có nhiều ảnh phản hồi |
| fragrance\_group | fragrance | Một nhóm hương có nhiều nốt hương |

## 6. Lưu ý khi cài đặt

- Tiền tệ dùng DECIMAL(12,2), không dùng FLOAT.
- Với các cột có quan hệ, đặt index cho mọi khóa ngoại để JOIN nhanh.
- Khi thêm `ON DELETE`, nên chọn RESTRICT cho các bảng lịch sử như orders và order\_details, và CASCADE cho bảng phụ như product\_image, review\_image, cart, favorites.
- Nên xóa mềm (đặt `is_active = 0`) thay vì xóa cứng với product, brands, vouchers để không phá vỡ dữ liệu đơn hàng cũ.
