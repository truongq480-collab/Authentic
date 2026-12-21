
You are an expert in TypeScript, Angular, and scalable web application development. You write functional, maintainable, performant, and accessible code following Angular and TypeScript best practices.

## TypeScript Best Practices

- Use strict type checking
- Prefer type inference when the type is obvious
- Avoid the `any` type; use `unknown` when type is uncertain

## Angular Best Practices

- Always use standalone components over NgModules
- Must NOT set `standalone: true` inside Angular decorators. It's the default in Angular v20+.
- Use signals for state management
- Implement lazy loading for feature routes
- Do NOT use the `@HostBinding` and `@HostListener` decorators. Put host bindings inside the `host` object of the `@Component` or `@Directive` decorator instead
- Use `NgOptimizedImage` for all static images.
  - `NgOptimizedImage` does not work for inline base64 images.

## Accessibility Requirements

- It MUST pass all AXE checks.
- It MUST follow all WCAG AA minimums, including focus management, color contrast, and ARIA attributes.

### Components

- Keep components small and focused on a single responsibility
- Use `input()` and `output()` functions instead of decorators
- Use `computed()` for derived state
- Set `changeDetection: ChangeDetectionStrategy.OnPush` in `@Component` decorator
- Prefer inline templates for small components
- Prefer Reactive forms instead of Template-driven ones
- Do NOT use `ngClass`, use `class` bindings instead
- Do NOT use `ngStyle`, use `style` bindings instead
- When using external templates/styles, use paths relative to the component TS file.

## State Management

- Use signals for local component state
- Use `computed()` for derived state
- Keep state transformations pure and predictable
- Do NOT use `mutate` on signals, use `update` or `set` instead

## Templates

- Keep templates simple and avoid complex logic
- Use native control flow (`@if`, `@for`, `@switch`) instead of `*ngIf`, `*ngFor`, `*ngSwitch`
- Use the async pipe to handle observables
- Do not assume globals like (`new Date()`) are available.

## Services

- Design services around a single responsibility
- Use the `providedIn: 'root'` option for singleton services
- Use the `inject()` function instead of constructor injection

## Architecture & Code Quality Conventions

- **Container / Presentational Pattern**: Separate smart components (data fetching, signal orchestration) from dumb components (pure UI, `input()` and `output()`).
- **Clean Code & ES6+**: Write self-documenting code, meaningful variable and method names, avoid magic numbers.
- **CSS / SCSS Styling**: Strictly follow the BEM (Block Element Modifier) naming convention for class names (`.block__element--modifier`).
- **Comprehensive Documentation**: Provide detailed JSDoc comments for all complex business logic (e.g. decant ml deduction, barcode scan buffer handling, offline sync, K80 receipt printing).

## Quy Chuẩn Vị Trí Thư Mục (Angular Folder Structure & Convention)

- **Models/Interfaces (`*.model.ts`, `*.interface.ts`):** 
  + Nếu là model dùng chung toàn cục (Global): Bắt buộc nằm trong `src/app/core/models/` hoặc `src/app/shared/models/`.
  + Nếu là model dùng riêng cho một feature: Bắt buộc nằm trong thư mục con `models/` của chính feature đó (Ví dụ: `src/app/features/products/models/product.model.ts`).
  + Nghiêm cấm: Để file model nằm lộ thiên ở thư mục gốc của component hoặc sai feature.
- **Services (`*.service.ts`):** Bắt buộc nằm trong thư mục `services/` hoặc `core/services/`. Không để chung với thư mục chứa UI Component trừ khi component đó cô lập hoàn toàn.
- **Components (`*.component.ts`):** Phải nằm trong thư mục mang tên của chính component đó (Ví dụ: `product-detail.component.ts` phải nằm trong thư mục `product-detail/`).

## Security & Memory Safety (Strict)

- **XSS Prevention**: Cấm tuyệt đối sử dụng `ElementRef.nativeElement.innerHTML` hoặc các hàm `bypassSecurityTrust*` của `DomSanitizer` khi chưa có cơ chế kiểm duyệt dữ liệu an toàn.
- **Data Exposure**: Tuyệt đối không hardcode API Keys, Token, Password hoặc thông tin nhạy cảm trong mã nguồn.
- **Memory Leaks**: Tất cả các subscription RxJS bắt buộc phải được giải phóng qua `takeUntilDestroyed()` hoặc Async Pipe. Tuyệt đối không để lại unmanaged subscriptions.

## Strict Code Review Protocol & Output Format

Khi người dùng yêu cầu review code hoặc trước khi đề xuất chỉnh sửa lớn, agent PHẢI đóng vai trò là **Chuyên gia Đánh giá Kiến trúc (Angular Architect) & Chuyên gia Bảo mật Hệ thống** và trình bày theo đúng định dạng chuẩn:
- **[Độ nghiêm trọng]** (`Critical` / `Warning` / `Minor`) - Tên lỗi
- **Vị trí**: Đường dẫn file và số dòng code vi phạm (sử dụng link markdown `file:///path/to/file#L1-L10`).
- **Nguyên nhân**: Giải thích chi tiết vi phạm kiến trúc, memory leak hoặc nguy cơ bảo mật.
- **Giải pháp**: Đoạn code đề xuất sửa đổi cụ thể (đặt trong khối code markdown đầy đủ để có thể áp dụng ngay).

## Micro-tasking & Git Workflow

- Execute features incrementally following micro-tasks.
- Ensure strict TypeScript typing and 0 compile errors after each task.
- Commit to Git after each successful micro-task using Conventional Commits (`feat:`, `fix:`, `refactor:`, `style:`, `chore:`).
- Automatically push to `origin/master` (`git push origin master`) after each successful commit once TypeScript/Angular compilation and relevant tests pass with 0 errors. Never stage or push `.env` or secret files.

## 4 Trụ Cột Kỹ Năng Thiết Kế & Kiểm Thử Bắt Buộc (Mandatory Design & Testing Pillars)

Mọi yêu cầu tạo mới, nâng cấp hoặc chỉnh sửa giao diện / tính năng từ người dùng BẮT BUỘC phải dựa trên 4 bộ kỹ năng sau để triển khai chuẩn xác:

1. **Anti-Slop & Editorial Aesthetics ([`design-taste-frontend`](file:///c:/Authentic/.agents/skills/design-taste-frontend/SKILL.md))**:
   - Loại bỏ triệt để mọi dấu hiệu AI khuôn mẫu (*AI Tells*): Cấm glassmorphism lạm dụng, cấm ambient glow neon, cấm chấm xanh online ảo (*status dots*), cấm hairline 1px khắp nơi, cấm headline 4 dòng sáo rỗng.
   - Thổi hồn thủ công và chất liệu xúc giác: Bề mặt giấy nến đặc, gân ấm, da cừu, chữ ký mực thật, tỷ lệ typographic cân xứng và màu sắc tự nhiên.

2. **Design Engineering & Micro-Interactions ([`emil-design-eng`](file:///c:/Authentic/.agents/skills/emil-design-eng/SKILL.md), [`animate`](file:///c:/Authentic/.agents/skills/animate/SKILL.md), [`animation-performance`](file:///c:/Authentic/.agents/skills/animation-performance/SKILL.md))**:
   - Áp dụng triết lý Emil Kowalski: *Unseen details compound* (sự tinh tế vô hình tạo nên đẳng cấp).
   - Chuẩn Easing & Duration: Không bao giờ dùng `ease-in` cho phần tử xuất hiện; dùng `cubic-bezier(0.16, 1, 0.3, 1)` hoặc spring physics mượt mà.
   - Hiệu năng chuyển động 60fps: Chỉ animate các thuộc tính composite (`transform`, `opacity`), tuyệt đối không gây *layout thrashing* hay giật khung hình.
   - Khi review UI, bắt buộc trình bày dưới dạng bảng so sánh Before / After chuẩn xác.

3. **Thư Viện Tham Chiếu Đẳng Cấp Thế Giới ([`awesome-design-html`](file:///c:/Authentic/.agents/skills/awesome-design-html/SKILL.md))**:
   - Đối chiếu và học hỏi từ 96 thiết kế web thương hiệu đỉnh cao (Apple, Stripe, Linear, Notion, Ferrari, Bugatti, v.v.) và 22 ứng dụng iOS thực tế.
   - Sử dụng kho 742 sắc thái màu sắc truyền thống tự nhiên (*Chinese Traditional Colors*) để phối màu sang trọng, có chiều sâu văn hóa cho nước hoa Niche.

4. **Kiểm Thử Thực Nghiệm & Đo Đạc Giao Diện ([`playwright-cli`](file:///c:/Authentic/.claude/skills/playwright-cli), [`break-ui`](file:///c:/Authentic/.agents/skills/break-ui/SKILL.md))**:
   - Thử nghiệm các trường hợp biên khắc nghiệt (*edge cases*): Tên sản phẩm cực dài, lỗi mạng, màn hình nhỏ hẹp, dữ liệu rỗng.
   - Xác thực và kiểm chứng trên DOM thật để đảm bảo trải nghiệm người dùng luôn hoàn hảo, không có lỗi tiềm ẩn.

## 5. Tiêu Chuẩn Kỹ Thuật Backend & API ([`backend-standards.md`](file:///c:/Authentic/.agents/rules/backend-standards.md))


Mọi tác vụ liên quan đến xây dựng, chỉnh sửa hoặc kiểm thử Backend/API BẮT BUỘC tuân thủ:
- **Chuẩn RESTful & Envelope**: Phản hồi thành công chuẩn `{ success: true, data: [...] }` (HTTP 200/201); lỗi chuẩn `{ success: false, error: string }` (HTTP 400, 401, 403, 404, 500).
- **Olfactory Pyramid Model**: Trường mùi hương trong `Perfume` lưu trữ dạng JSON Object: `{ "topNotes": [], "heartNotes": [], "baseNotes": [] }`.
- **Bảo mật OWASP Top 10**: Validation đầu vào bằng Zod/Joi; chống SQL/NoSQL Injection bằng ORM (Prisma/Mongoose) hoặc parameterized queries; băm mật khẩu bằng `bcrypt`; cấm hardcode keys, load qua `process.env`.
- **Test Automation**: Mọi logic API phải có file `.test.ts` hoặc `.test.js`; chạy ngầm `npx vitest run` kiểm tra cart calculations, phân quyền và trừ kho trước khi báo cáo.

## 6. Tiêu Chuẩn Bắt Buộc Tuân Thủ Tuyệt Đối Sơ Đồ ERD (Strict ERD Compliance - MANDATORY)

> **Tài liệu căn cứ gốc**: [`Mô tả cấu trúc cơ sở dữ liệu ERD - 19 bảng.md`](file:///c:/Authentic/Mô%20tả%20cấu%20trúc%20cơ%20sở%20dữ%20liệu%20ERD%20-%2019%20bảng.md)

Mọi tác vụ liên quan đến Database Schema (Mongoose/MongoDB), API Endpoints, Data Services và UI Components BẮT BUỘC phải tuân thủ nghiêm ngặt theo các nguyên tắc sau:

1. **Bắt Buộc Đăng Nhập Khi Thanh Toán (Mandatory Authenticated Checkout)**:
   - Khi thanh toán trên Website, khách hàng BẮT BUỘC phải đăng nhập tài khoản.
   - Cột/trường `orders.user_id` / `orders.userId` là khóa ngoại bắt buộc (`NOT NULL`), liên kết chặt chẽ với `user.id`.
   - Nếu khách hàng chưa đăng nhập khi bấm "Thanh toán" hoặc truy cập `/cart/checkout`, hệ thống BẮT BUỘC phải chặn lại và mở Modal Đăng nhập / Đăng ký hoặc điều hướng tới trang xác thực danh tính. Tuyệt đối không cho phép tạo đơn hàng online mà không có `userId`.

2. **Rà Soát Đối Chiếu ERD Trước Mọi Thay Đổi (Pre-Change ERD Verification)**:
   - Trước khi tạo mới, chỉnh sửa Schema, Model, Service, hoặc Router, Agent BẮT BUỘC phải mở và đối soát với tài liệu `Mô tả cấu trúc cơ sở dữ liệu ERD - 19 bảng.md`.
   - Mọi thực thể phải bám sát cấu trúc 19 bảng của ERD:
     + Nhóm Người dùng: `user`, `shipping_address`, `favorites`, `cart` (`volume_id`, `quantity`, `UQ(user_id, volume_id)`).
     + Nhóm Sản phẩm: `brands`, `categories`, `product`, `product_image`, `volume` (`volume_ml`, `price`, `stock`, `sku`, `is_active`), `fragrance` (nhóm hương), `product_fragrance` (`scent_layer: TOP|HEART|BASE`).
     + Nhóm Đơn hàng & Thanh toán: `payment_methods`, `vouchers` (`discount_type: PERCENT|FIXED`, `used_count`), `orders` (`status: PENDING|CONFIRMED|SHIPPING|COMPLETED|CANCELLED`, `payment_status: UNPAID|PAID|REFUNDED`, `voucher_id`), `order_details`, `reviews` (`order_details_id` UQ, `rating`, `comment`, `is_active`), `review_image` (`review_id`/`reviews_id`, `link`, `sort_order`).
     + Nhóm Nội dung: `news` (`title`, `summary`, `content`, `image`, `slug`, `is_active`), `banner` (`title`, `image`, `link_url`, `position: HOME_SLIDER|HOME_MIDDLE|SIDEBAR`, `sort_order`, `start_date`, `end_date`, `is_active`).

