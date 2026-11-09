# TIÊU CHUẨN KỸ THUẬT BACKEND CHO SHOP NƯỚC HOA CAO CẤP
> **Dự án**: AUTHENTIC Haute Parfumerie
> **Phạm vi**: Toàn bộ các API Endpoints, Database Schemas, Logic Nghiệp vụ & Test Automation.

---

## 1. THIẾT KẾ KIẾN TRÚC & API (RESTful & Response Envelope)

### 1.1. Cấu trúc Tổ chức Thư mục (Express 5 SSR Monorepo)
- **Vị trí**: Toàn bộ mã nguồn API Backend được đặt trong thư mục `src/server/` (chia sẻ runtime với Express 5 SSR tại `src/server.ts`).
- **Phân lớp kiến trúc Clean Architecture**:
  - `src/server/routes/`: Định nghĩa các router RESTful (vd: `perfume.routes.ts`, `cart.routes.ts`, `order.routes.ts`).
  - `src/server/controllers/`: Tiếp nhận HTTP Request, gọi validator và trả về Envelope chuẩn.
  - `src/server/services/`: Chứa nghiệp vụ kinh doanh cốt lõi (tính giá chiết ml, trừ hao hụt 1.5%, kiểm tra tồn kho Flacon).
  - `src/server/models/`: Định nghĩa Mongoose Schemas & TypeScript interfaces tương ứng.
  - `src/server/validations/`: Chứa các Zod Schemas để validate dữ liệu đầu vào.
  - `src/server/middlewares/`: Xác thực JWT, phân quyền (Role Guard), xử lý lỗi tập trung (Error Handler).

### 1.2. Cấu trúc Endpoint
- Xây dựng API theo chuẩn RESTful sạch, phân cấp tài nguyên rõ ràng và có tiền tố versioning:
  - `GET    /api/v1/perfumes` (Danh sách nước hoa & lọc theo nhóm hương, thương hiệu)
  - `GET    /api/v1/perfumes/:id` (Chi tiết dòng nước hoa & các biến thể dung tích chiết)
  - `POST   /api/v1/cart` (Thêm/cập nhật giỏ hàng)
  - `POST   /api/v1/orders` (Tạo đơn hàng Online/POS)
  - `POST   /api/v1/lab/decant-deduction` (Xác nhận trạm chiết & trừ kho ml)

### 1.3. Chuẩn định dạng phản hồi (Response Envelope)
- **Thành công (HTTP Status 200 / 201)**:
  Bắt buộc trả về đúng cấu trúc:
  ```json
  {
    "success": true,
    "data": [...] 
  }
  ```
- **Thất bại / Lỗi (HTTP Status 400, 401, 403, 404, 500)**:
  Bắt buộc trả về đúng mã trạng thái HTTP tương ứng kèm thông điệp rõ ràng:
  ```json
  {
    "success": false,
    "error": "Thông báo lỗi chi tiết cho client"
  }
  ```
  - `400 Bad Request`: Dữ liệu đầu vào không hợp lệ (Validation error).
  - `401 Unauthorized`: Chưa đăng nhập hoặc Token hết hạn / không hợp lệ.
  - `403 Forbidden`: Không đủ quyền hạn truy cập tài nguyên (ví dụ: Khách truy cập API Admin).
  - `404 Not Found`: Không tìm thấy tài nguyên (Perfume/Order không tồn tại).
  - `500 Internal Server Error`: Lỗi máy chủ chưa được kiểm soát.

---

## 2. KIỂU DỮ LIỆU NƯỚC HOA CHUYÊN SÂU (Olfactory Pyramid & Mongoose Schema)

- Cơ sở dữ liệu: **MongoDB** kết hợp **Mongoose ODM**.
- Schema `Perfume` bắt buộc phải lưu cấu trúc các tầng hương dưới dạng một **JSON Sub-document / Object chuẩn mực**, tuyệt đối không lưu chuỗi text lộn xộn:
  ```typescript
  const OlfactoryPyramidSchema = new Schema({
    topNotes: { type: [String], required: true },
    heartNotes: { type: [String], required: true },
    baseNotes: { type: [String], required: true }
  }, { _id: false });
  ```
  Dữ liệu lưu trữ:
  ```json
  {
    "topNotes": ["Nghệ tây (Saffron)", "Hạnh nhân đắng (Bitter Almond)"],
    "heartNotes": ["Hoa nhài Grandiflorum Ai Cập", "Gỗ tuyết tùng Virginia"],
    "baseNotes": ["Long diên hương (Ambergris)", "Hương gỗ", "Xạ hương Cashmere"]
  }
  ```
- Định dạng này phải đồng bộ 100% với Interface `OlfactoryPyramid` trên Frontend:
  - `topNotes`: Mảng các nốt hương đầu (tỏa hương 15 phút đầu).
  - `heartNotes`: Mảng các nốt hương giữa / chủ đạo (tỏa hương 2-4 giờ tiếp theo).
  - `baseNotes`: Mảng các nốt hương đáy / lưu hương bền lâu (tỏa hương 6-12+ giờ).

---

## 3. BẢO MẬT & GUARDRAILS (OWASP Top 10)

### 3.1. Data Validation (Input Filtering với Zod)
- Mọi dữ liệu do client gửi lên (số lượng chai, dung tích ml chiết, thông tin thanh toán, email đăng ký, voucher code) bắt buộc phải qua bộ lọc **Zod Schema** trước khi đưa vào Service/Controller xử lý:
  ```typescript
  export const DecantOrderDtoSchema = z.object({
    perfumeId: z.string().min(1),
    variantVolume: z.number().positive(),
    quantity: z.number().int().positive().max(10),
    // ...
  });
  export type DecantOrderDto = z.infer<typeof DecantOrderDtoSchema>;
  ```
- Ngăn chặn triệt để dữ liệu âm (dung tích ml <= 0, giá tiền <= 0), chuỗi quá dài gây DoS, hoặc payload chứa ký tự lạ.

### 3.2. Chống NoSQL Injection & Query Sanitization
- Bắt buộc sử dụng Mongoose casting & Zod validation để khử sạch mọi query operators độc hại (`$where`, `$gt`, `$ne` do user truyền qua URL params / query).
- Sử dụng parameterized queries và sanitize filter objects trước khi chuyển vào model queries (`findById`, `findOne`, `create`).

### 3.3. An toàn Dữ liệu & Quản lý Bí mật (Secrets Management)
- Mật khẩu người dùng / nhân viên bắt buộc phải được băm bảo mật bằng thuật toán `bcrypt` với cost factor tối thiểu là `10`.
- Tuyệt đối không hardcode API Keys, MongoDB Connection URI, JWT Secret Key hay bất kỳ thông tin nhạy cảm nào trong mã nguồn. Mọi biến môi trường phải được nạp an toàn thông qua `process.env`.


---

## 4. QUY TRÌNH CHẠY TEST TỰ ĐỘNG (Vitest Automation)

### 4.1. Bắt buộc tạo File Test đi kèm
- Sau khi viết bất kỳ logic API, service hoặc nghiệp vụ tính toán nào, bắt buộc phải tự động tạo file kiểm thử tương ứng có đuôi:
  - `*.test.ts` (hoặc `*.spec.ts` / `*.test.js`).

### 4.2. Tự động kiểm thử trước khi báo cáo
- Sử dụng Terminal chạy ngầm lệnh `npx vitest run` để kiểm tra toàn bộ test suite.
- Các module nghiệp vụ trọng yếu bắt buộc phải đạt 100% pass:
  1. **Tính tiền giỏ hàng (Cart Calculations)**: Tính toán chính xác giá chiết, chi phí phụ kiện vỏ chai, tỷ lệ hao hụt 1.5%, chiết khấu voucher.
  2. **Phân quyền Admin (Role-based Authorization)**: Chặn khách mua hàng hoặc cashier truy cập vào API quản trị mật.
  3. **Trừ kho ml thực tế (Decant Inventory Deduction)**: Đảm bảo trừ đúng số ml chiết kèm tỷ lệ bay hơi 1.5% trên Flacon mở nắp, kiểm tra cảnh báo chai < 15ml.
- Chỉ báo cáo hoàn thành cho người dùng sau khi toàn bộ bài test chạy qua thành công 100%.

---

## 5. QUY CHUẨN BẮT BUỘC TUÂN THỦ SƠ ĐỒ ERD (Strict ERD Compliance)

> **Tài liệu tham chiếu gốc**: [`Mô tả cấu trúc cơ sở dữ liệu ERD - 17 bảng.md`](file:///c:/Authentic/Mô%20tả%20cấu%20trúc%20cơ%20sở%20dữ%20liệu%20ERD%20-%2017%20bảng.md)

1. **Bắt Buộc Đăng Nhập Khi Thanh Toán (`orders.user_id`)**:
   - Đơn hàng Web BẮT BUỘC phải có `user_id` / `userId` (khóa ngoại `NOT NULL`).
   - Cấm đặt hàng trên website nếu chưa xác thực JWT tài khoản.
2. **Quản Lý Phương Thức Thanh Toán Động (`payment_methods`)**:
   - Bắt buộc triển khai collection `payment_methods` theo Bảng 3.1 ERD để Admin bật/tắt COD, VietQR, Card...
   - Đơn hàng `orders` phải lưu `paymentMethodId` (FK) liên kết tới `payment_methods.id`.
3. **Lưu Vết Voucher (`orders.voucher_id`)**:
   - Đơn hàng `orders` bắt buộc lưu `voucher_id` (hoặc `voucherId`) khi có áp dụng mã giảm giá và tự động tăng `vouchers.used_count`.
4. **Đồng Bộ Giỏ Hàng (`cart`) & Yêu Thích (`favorites`)**:
   - Bắt buộc đồng bộ dữ liệu giỏ hàng và wishlist lên Server theo tài khoản `user_id`.

