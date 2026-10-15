# DESIGN SYSTEM & BRAND GUIDELINES: AUTHENTIC HAUTE PARFUMERIE
> **Source:** Stitch MCP Project `projects/17677554670789020553`  
> **Brand Identity:** AUTHENTIC Haute Parfumerie (Decant Privé Atelier & E-commerce Boutique)  
> **Extracted on:** 2026-10-15  

---

## 1. Brand Identity & Aesthetics

### 1.1. Brand Narrative
The brand evokes an intimate, sensory journey through rare olfactory artistry. Tailored for connoisseurs, discerning collectors, and lovers of artisanal fragrance, the interface merges classical Parisian haute-parfumerie poise with understated modern minimalism.

### 1.2. Visual Aesthetic Principles
- **Deep Obsidian & Warm Amber Contrasts**: Channel liquid extract, vintage crystal decanters, and private salon lighting.
- **Champagne Gold Accents**: Provide meticulous, jewelry-grade focal points without ostentation.
- **Generous Editorial Breathing Room**: Precise proportions, hairline framing, and tactile micro-interactions that mirror handling high-grade glass flacons and wax seals.
- **Zero Stark Whites**: A foundational ground of warm alabaster/ivory parchment canvas that eliminates clinical digital whites.

---

## 2. Color Palette & Design Tokens

### 2.1. Core Brand Colors

| Token Name | Hex Code | Role & Usage Description |
| :--- | :---: | :--- |
| **Primary (Matured Amber)** | `#8C5E28` | Key calls-to-action, active selection states, price highlights, and focus accents. Evokes resinous labdanum, bourbon vanilla, and golden extracts. |
| **Primary Deep** | `#704612` | High-contrast variant for active states, pressed button states, and deep border accents. |
| **Primary Container** | `#FFE3C9` | Soft warm amber tint for active container surfaces, badge fills, and highlight bands. |
| **Secondary (Noir Obsidian)** | `#141210` | The primary anchor for high-contrast typography, structural outlines, key brand statements, and hero banners. |
| **Secondary Variant** | `#181411` | Top notification bar, footer background, and dark card surfaces. |
| **Tertiary (Champagne Gold)** | `#D4AF37` / `#C59948` | Bespoke micro-accents, badge outlines, rating stars, hover borders, and authenticity seals. |
| **Tertiary Light** | `#E6CA85` / `#FFE088` | Gilded shimmers, laser-engraved highlights, and focus halos. |
| **Neutral Canvas (Warm Alabaster/Ivory)** | `#FBF8F3` / `#FCF9F4` | The foundational ground for light mode, providing a warm, parchment-like canvas. |

### 2.2. Surface Elevation & Background Hierarchy

| Level | Token / Variable | Hex / RGBA | Role & Application |
| :--- | :--- | :--- | :--- |
| **Base Ground** | `surface` | `#FCF9F4` | Global page body background across storefront. |
| **Elevated Surface** | `surface-container-lowest` | `#FFFFFF` | Product cards, floating trays, modal boxes. |
| **Subtle Surface** | `surface-container-low` | `#F6F3EE` | Secondary trays, filter pill backgrounds, table zebra striping. |
| **Container Mid** | `surface-container` | `#F0EDE9` | Sidebar surfaces, input fills, dropdown panels. |
| **Container High** | `surface-container-high` | `#EBE8E3` | Hover states on list items, active filter pills. |
| **Container Highest** | `surface-container-highest` | `#E5E2DD` | Dividers, search input borders in inactive state. |
| **Dim Surface Line** | `surface-dim` | `#DCDAD5` | Subtle 1px structural hairline rules and borders. |

### 2.3. Text & Typography Colors

| Token Name | Hex Code | Application |
| :--- | :---: | :--- |
| **On Surface (Text Main)** | `#1C1C19` / `#181411` | Primary headings, product names, price numbers, and high-emphasis body text. |
| **On Surface Variant (Text Sub)** | `#50453A` / `#6B625B` | Subtitles, short descriptions, category notes, fragrance family names. |
| **Outline (Text Muted)** | `#837568` / `#9E948A` | Batch codes, inactive tags, placeholder text, SKU labels. |
| **Inverse On Surface (Text Light)** | `#F3F0EB` / `#FCF9F4` | Text on Noir Obsidian and Matured Amber buttons/banners. |

### 2.4. Semantic & Status Colors

| State | Hex Code | Meaning & Application |
| :--- | :---: | :--- |
| **Success** | `#2E7D32` | In-stock status, payment success, sterile seal verified. |
| **Warning** | `#ED6C02` | Low Flacon alert (<15ml remaining), pending decant order. |
| **Error / Critical** | `#BA1A1A` / `#93000A` | Empty flacon (<5ml), validation errors, order cancelled. |
| **Info** | `#0288D1` | Delivery status, tracking sync, system notes. |

---

## 3. Typography System

### 3.1. Font Pairings
- **Display & Headings (Serif)**: `'Playfair Display', Georgia, serif`  
  Conveys heritage, craft, luxury, and prestige. Italic variants are selectively applied for olfactory families (e.g., *Extrait de Parfum*, *Bois Oriental*) and expressive storytelling.
- **Body & Functional UI (Sans-Serif)**: `'Plus Jakarta Sans', -apple-system, sans-serif`  
  Ensures instant clarity for fragrance notes (Top, Heart, Base), volume breakdowns (Chiết 10ml, 50ml, 100ml Flacon), prices, and POS/checkout logistics.
- **Vietnamese Language Handling**: Include `word-break: keep-all` to prevent unnatural word wrapping on single Vietnamese syllables.

### 3.2. Type Scale & Hierarchy

| Typography Token | Font Family | Size | Weight | Line Height | Letter Spacing | Case |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| `headline-display` | Playfair Display | **56px** | 500 | 64px | -0.02em | Normal |
| `headline-display-mobile` | Playfair Display | **36px** | 500 | 44px | -0.01em | Normal |
| `headline-lg` | Playfair Display | **40px** | 400 | 48px | -0.01em | Normal |
| `headline-lg-mobile` | Playfair Display | **28px** | 400 | 36px | Normal | Normal |
| `headline-md` | Playfair Display | **28px** | 500 | 36px | Normal | Normal |
| `headline-sm` | Playfair Display | **20px** | 600 | 28px | Normal | Normal |
| `title-lg` | Plus Jakarta Sans | **18px** | 600 | 26px | +0.01em | Normal |
| `body-lg` | Plus Jakarta Sans | **16px** | 400 | 26px | Normal | Normal |
| `body-md` | Plus Jakarta Sans | **14px** | 400 | 22px | Normal | Normal |
| `label-caps` | Plus Jakarta Sans | **11px** | 600 | 16px | **+0.15em** | **UPPERCASE** |
| `label-md` | Plus Jakarta Sans | **13px** | 500 | 18px | Normal | Normal |
| `label-sm` | Plus Jakarta Sans | **11px** | 500 | 16px | Normal | Normal |

---

## 4. Layout & Spacing Rules

### 4.1. Responsive Fluid Grid System
- **Desktop (12 Columns, max-width 1360px – 1440px)**:
  - Columns: 12
  - Gutter: `1.5rem` (`24px`)
  - Canvas Margin: `3rem` (`48px`)
  - Layout favors asymmetric spans (e.g. 5-column editorial sticky product narrative vs. 7-column staggered visual imagery).
- **Tablet (8 Columns, 768px – 1024px)**:
  - Columns: 8
  - Gutter: `1.5rem` (`24px`)
  - Canvas Margin: `2rem` (`32px`)
  - Product grids reflow into 2 or 3 columns.
- **Mobile (4 Columns, < 768px)**:
  - Columns: 4
  - Gutter: `1rem` (`16px`)
  - Canvas Margin: `1.25rem` (`20px`)
  - Sticky bottom action sheets accommodate volume selectors and cart triggers for easy thumb reach.

### 4.2. Spacing Scale

```scss
$space-xs:     0.25rem; // 4px  - Micro element padding, badge gaps
$space-sm:     0.5rem;  // 8px  - Compact element gaps, button icon spacing
$space-md:     1rem;    // 16px - Standard internal card padding, input fields
$space-lg:     1.5rem;  // 24px - Section gutter, card spacing, grid gap
$space-xl:     2.5rem;  // 40px - Major section separations, hero margins
$space-2xl:    3.75rem; // 60px - Feature showcase blocks
$space-3xl:    5rem;    // 80px - Editorial luxury spread breathing space
```

---

## 5. Elevation, Shapes & Depth

### 5.1. Shapes & Geometric Philosophy
- **Sharp, Razor-Cut Contours (`roundedness: 0` / 90° corners)**: Inspired by faceted glass crystal flacons, beveled mirrors, and structured bespoke packaging.
- **Cards, Modals, and Media Holders**: Strict crisp rectangular corners enforce architectural clarity and timeless permanence.
- **Exceptions for Micro-Elements (`border-radius: 9999px`)**: Strictly reserved for swatch color dots, scent ingredient circles, status indicator pips, and round icon buttons (e.g. wishlist pin, audio profile trigger).
- **Dividers & Borders**: 1px uniform hairline rules anchor layouts, keeping geometric blocks clean and disciplined.

### 5.2. Elevation & Halos
Visual hierarchy avoids heavy, dark drop shadows. Instead, it relies on crisp tonal layering, subtle amber luminescence, and delicate hairline definition:

- **Flat Surfaces & Layering**: Base rests at `#FBF8F3`. Floating elements sit on pure `#FFFFFF` bounded by an ultra-fine border: `1px solid rgba(20, 18, 16, 0.08)`.
- **Amber & Champagne Halos**: Interactive elements on hover exhibit a soft, ambient glow:
  ```css
  box-shadow: 0px 12px 32px -4px rgba(140, 94, 40, 0.12);
  ```
- **Elevated Drawers & Carts**: Flyout mini-carts and quick-look drawers receive a directional shadow:
  ```css
  box-shadow: 0px 20px 48px -8px rgba(20, 18, 16, 0.12);
  backdrop-filter: blur(6px);
  background: rgba(20, 18, 16, 0.45);
  ```
- **Sticky Glass Elements**: Top navigation and bottom floating checkout bars feature glassmorphism:
  ```css
  background: rgba(251, 248, 243, 0.88);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid rgba(197, 153, 72, 0.25);
  ```

---

## 6. Component Design Specifications

### 6.1. Buttons
- **Primary Button**: Solid Noir Obsidian (`#141210`) fill with warm ivory text (`#FBF8F3`), sharp corners, uppercase `label-caps` (`tracking: 0.15em`). On hover, transitions smoothly to Amber (`#8C5E28`) with an ambient gold glow.
- **Secondary / Outline Button**: 1px border in Obsidian or Champagne Gold (`rgba(212, 175, 55, 0.6)`), transparent background, noir text. On hover, background shifts to `#F3EDE2`.
- **Text Link CTA**: Serif or tracked sans-serif with a persistent 1px baseline underline set 4px below text, expanding to Amber on hover.

### 6.2. Badges & Tags
- **Geometry**: Sharp rectangular tags with `4px 8px` padding.
- **100% Authentic**: Translucent champagne gold background (`rgba(212, 175, 55, 0.1)`), hairline border `rgba(212, 175, 55, 0.4)`, text in `#8C5E28`.
- **Chiết 10ml (Decant)**: Crisp `#141210` outline, ivory fill, noir text.
- **Niche / Bestseller**: Solid `#141210` fill with `#FBF8F3` text, positioned discreetly at the top-left corner of product media.

### 6.3. Product Cards
- **Ratio**: 3:4 portrait imagery with neutral stone/ivory photo backgrounds.
- **Hover Micro-interaction**: Secondary lifestyle shot reveal with subtle zoom (`scale: 1.02`), while a floating quick-action tray rises from the bottom edge.
- **Olfactory Notes Preview**: Rendered in condensed `label-sm` beneath the product name (e.g., *Hương chính: Saffron, Hạnh nhân đắng, Gỗ tuyết tùng*).
- **Dual Price Display**: Clear comparative pricing between Decant (e.g. *Chiết 10ml: 850.000₫*) and Fullbox (e.g. *Chai gốc: 8.900.000₫*).

### 6.4. Fragrance Decant & Volume Selector
- Segmented linear button group for volume options: `2ml (Vial Sample)`, `5ml (Travel)`, `10ml (Signature Best-Seller)`, `20ml (Long-term)`, `Chai Fullbox (Seal)`.
- **Inactive State**: Border `1px solid rgba(20, 18, 16, 0.12)`, transparent background, noir text.
- **Active State**: Border `1px solid #141210`, background `#141210`, text `#FBF8F3`, marked with a mini gold pip.

### 6.5. Filter Controls
- Accordion filters with `Playfair Display` subsection headers.
- Checkboxes: Sharp squares (`16x16px`) with 1px border; checked state fills with Noir Obsidian and displays an Amber check icon.
- Fragrance Family Sensory Pills: Interactive pills (Gỗ / Woody, Hoa / Floral, Phương Đông / Oriental) that tint to Warm Amber when toggled.

---

## 7. Stitch Project Screen Inventory & Route Mapping

| Screen ID | Stitch Screen Title | Target Route | Core Purpose & Key Elements |
| :--- | :--- | :--- | :--- |
| `f15e6d7ea8d9470da4884bc50aadf21a` | Trang Chủ - L'Élixir Haute Parfumerie | `/home` | Master brand portal, hero bottle showcase, 4 category cards, brand partner grid, sterile lab commitment, client reviews. |
| `fbc7c7bdc2364d12ae65aeead75a301a` | Trang Chủ Chuyên Biệt Nước Hoa Chiết - Decant Privé Atelier | `/decant` | Specialized decant atelier page, 4 volume size cards, on-card volume selectors, Discovery Coffret gift set. |
| `3355dc7c6ae24fb6864cfced97eb18e9` | Danh Sách Nước Hoa & Bộ Lọc Chuyên Sâu | `/products` | 12-col layout with faceted filter sidebar (Brand, Scent, Price slider, Notes), active filter tags, sort dropdown, pagination. |
| `538536999d604569bc987dd4280f5070` | Chi Tiết Sản Phẩm - Baccarat Rouge 540 Extrait | `/products/:id` | High-res gallery, dynamic decant volume selector, 100% cost offset banner, fragrance pyramid, scent metrics radar, 4-step sterile process. |
| `5240fb47f78c4392bdc4bb2c9080bce4` | Giỏ Hàng & Thanh Toán - L'Élixir Haute Parfumerie | `/cart` & `/checkout` | Stepper progress, free shipping progress bar, promo vouchers, delivery address form, VietQR 24/7 dynamic payment. |
| `3b4369f05f994161ab12bc2cc28f720e` | Giao Diện Máy POS Bán Hàng & San Chiết | `/pos` | Touchscreen cashier terminal, global barcode buffer, flacon stock ml status dots, hold orders, VietQR, K80 thermal print. |
| `50b05a1448ce4f88bb8fd8fa21cd396a` | Tổng Quan Hoạt Động & Cảnh Báo Kho Chiết | `/admin/dashboard` | KPI analytics cards, critical flacon alert cards (<15ml), monthly decant volume trend bar chart, revenue distribution donut chart. |
| `ed87d2fa02ca4930bc0cd4a9f4aba716` | Quản Lý Đơn Hàng & Trạm San Chiết Vật Lý | `/admin/orders` | Decanting laboratory workbench, batch codes, precise ml deduction formula (+1.5% evaporation), sterile barcode label printing. |
| `f2d26a93ee95442db9a583e4180c41f7` | Quản Lý Sản Phẩm & Biến Thể San Chiết | `/admin/products` | Dynamic ML Multiplier formula configuration, flacon volume tracking, realtime price matrix table. |
| `c6c3e5e7be9b4aec97c4620601346231` | Header Component Độc Lập | Shared Layout | 3-tier master header: Notification topbar, Main logo & actions, Centered navigation menu. |
| `00858cc75d584a37a5872e9089aac3dc` | Footer Component Độc Lập | Shared Layout | 4-tier master footer: 4 trust pillars, VIP 15% newsletter, 4 content & salon columns, copyright & payment badges. |
