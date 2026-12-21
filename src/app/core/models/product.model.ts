/**
 * @file product.model.ts
 * @description Định nghĩa cấu trúc dữ liệu sản phẩm nước hoa cao cấp (Haute Parfumerie)
 * và các biến thể dung tích chiết (Vial 2ml, Travel 5ml, Signature 10ml, Long-term 20ml, Fullbox Flacon).
 */

/** Nồng độ tinh dầu nước hoa tiêu chuẩn quốc tế */
export type PerfumeConcentration =
  | 'EDC'        // Eau de Cologne (2 - 4% tinh dầu)
  | 'EDT'        // Eau de Toilette (5 - 15% tinh dầu)
  | 'EDP'        // Eau de Parfum (15 - 20% tinh dầu)
  | 'Parfum'     // Parfum / Pure Perfume (20 - 30% tinh dầu)
  | 'Extrait';   // Extrait de Parfum (30 - 40%+ tinh dầu đậm đặc)

/** Phân loại đối tượng mùi hương (hỗ trợ cả ENUM chuẩn ERD 2.3 MALE|FEMALE|UNISEX và Men|Women|Unisex) */
export type PerfumeGender = 'MALE' | 'FEMALE' | 'UNISEX' | 'Men' | 'Women' | 'Unisex';

/** Cấu trúc ảnh sản phẩm chuẩn ERD Bảng 2.4 `product_image` */
export interface ProductImage {
  id: string;
  link: string;
  isPrimary: boolean;
  sortOrder: number;
}

/** Liên kết nhóm hương theo tầng chuẩn ERD Bảng 2.7 `product_fragrance` */
export interface ProductFragranceLink {
  id?: string;
  productId?: string;
  fragranceId: string;
  scentLayer: 'TOP' | 'HEART' | 'BASE';
}

/** Các nhóm hương chính (Olfactory Fragrance Families) */
export type ScentFamily =
  | 'Woody'       // Nhóm Gỗ (Trầm hương, Đàn hương, Tuyết tùng)
  | 'Citrus'      // Nhóm Cam chanh tươi mát (Bergamot, Quýt, Bưởi)
  | 'Floral'      // Nhóm Hoa cỏ (Hoa hồng, Hoa nhài, Huệ tây)
  | 'Oriental'    // Nhóm Phương Đông (Hổ phách, Vani, Gia vị ấm)
  | 'Aromatic'    // Nhóm Thảo mộc (Oải hương, Xô thơm, Xạ hương)
  | 'Gourmand'    // Nhóm Ngọt ngào thực phẩm (Caramel, Cà phê, Chocolate)
  | 'Leather'     // Nhóm Da thuộc (Khói, Da thuộc mộc)
  | 'Aquatic';    // Nhóm Biển cả / Nước tươi mát

/**
 * Biến thể dung tích của một dòng nước hoa.
 * Mỗi dòng nước hoa có thể bán theo chai Fullbox hoặc chiết ra các size nhỏ.
 */
export interface PerfumeVariant {
  /** Mã định danh biến thể (Ví dụ: 'VAR-MFK-BR540-10ML') */
  id: string;
  /** Dung tích (ml): 2 (Vial), 5 (Travel), 10 (Signature), 20 (Long-term), 50/70/100 (Fullbox) */
  volumeMl: number;
  /** Tên hiển thị dung tích (Ví dụ: 'Chiết 10ml Signature', 'Fullbox 70ml Nguyên Seal') */
  label: string;
  /** Đánh dấu là hàng chiết hay chai nguyên seal */
  isDecant: boolean;
  /** Giá bán lẻ niêm yết (VNĐ — ERD Bảng 2.5: volume.price) */
  price: number;
  /** Giá vốn ước tính (VNĐ) */
  costPrice: number;
  /** Mã vạch Barcode dán trên thân chai dùng cho súng quét POS (Ví dụ: 'MFK-BR540-EXT-10ML') */
  barcode: string;
  /** Hệ số biên lợi nhuận áp dụng cho dung tích này (Ví dụ: 2.0x, 1.3x) */
  multiplier: number;
  /** Chi phí phụ kiện vỏ chai & vòi vi hạt tính vào giá bán (VNĐ) */
  accessoryCost: number;
  /** Tình trạng còn hàng để bán */
  isAvailable: boolean;
  /** Số lượng tồn kho biến thể dung tích (ERD Bảng 2.5: volume.stock) */
  stock?: number;
  /** Mã SKU phân loại kho (ERD Bảng 2.5: volume.sku) */
  sku?: string;
  /** Trạng thái kích hoạt bán biến thể (ERD Bảng 2.5: volume.is_active) */
  isActive?: boolean;
}

/**
 * Cấu trúc thông tin 3 tầng hương thơm đặc trưng của nước hoa
 */
export interface OlfactoryPyramid {
  /** Hương đầu (Top notes) - Tỏa hương ngay trong 15 phút đầu */
  top: string[];
  /** Hương giữa / Hương tim (Heart/Middle notes) - Linh hồn của mùi hương từ 15 - 60 phút */
  middle: string[];
  /** Hương cuối / Hương nền (Base notes) - Lưu hương lâu dài nhất trên da 4 - 12h+ */
  base: string[];
  /** Chuẩn hóa REST API Olfactory Pyramid */
  topNotes?: string[];
  heartNotes?: string[];
  baseNotes?: string[];
}

/**
 * Cấu trúc dữ liệu chi tiết chai nước hoa trong hệ thống Authentic
 */
export interface Product {
  /** Mã định danh sản phẩm (Ví dụ: 'PROD-MFK-BR540-EXT') */
  id: string;
  /** Tên đầy đủ (Ví dụ: 'Baccarat Rouge 540 Extrait de Parfum') */
  name: string;
  /** Chuỗi định danh URL thân thiện cho SEO (Ví dụ: 'baccarat-rouge-540-extrait') */
  slug?: string;
  /** Khóa ngoại thương hiệu (ERD Bảng 2.3: product.brand_id -> brands.id) */
  brandId?: string;
  /** Thương hiệu nhà hương (Ví dụ: 'Maison Francis Kurkdjian', 'Tom Ford', 'Le Labo') */
  brand: string;
  /** Mã danh mục định dạng sản phẩm (Ví dụ: 'CAT-DECANT', 'CAT-FULLBOX') */
  categoryId?: string;
  /** Nồng độ tinh dầu */
  concentration: PerfumeConcentration;
  /** Phân khúc giới tính */
  gender: PerfumeGender;
  /** Xuất xứ (Pháp, Ý, Anh, Mỹ...) */
  origin: string;
  /** Năm phát hành */
  releaseYear?: number;
  /** Nghệ nhân chế tác mùi hương (Perfumer / Nose) */
  perfumer?: string;
  /** Các nhóm hương chính */
  scentFamily: ScentFamily[];
  /** Kim tự tháp 3 tầng hương thơm */
  scentNotes: OlfactoryPyramid;
  /** Mô tả trải nghiệm cảm xúc và phong cách mùi hương */
  description: string;
  /** Ảnh đại diện chính */
  thumbnail: string;
  /** Bộ sưu tập ảnh chi tiết */
  images: string[];
  /** Cấu trúc ảnh sản phẩm chuẩn ERD Bảng 2.4 `product_image` */
  productImages?: ProductImage[];
  /** Dung tích chai gốc chuẩn của nhà sản xuất (Ví dụ: 70ml hoặc 100ml) */
  originalVolumeMl: number;
  /** Giá niêm yết chai Fullbox nguyên seal của hãng (VNĐ) */
  fullboxPrice: number;
  /** Danh sách các biến thể chiết và fullbox */
  variants: PerfumeVariant[];
  /** Điểm đánh giá trung bình (1 - 5 sao) */
  rating: number;
  /** Số lượt đánh giá */
  reviewCount: number;
  /** Tổng số lượng đã bán thực tế từ đơn hàng hợp lệ (ERD Bảng 3.3 & 3.4: orders + order_details) */
  soldCount?: number;
  /** Sản phẩm nổi bật (ERD Bảng 2.3: product.is_hot, đồng bộ với isFeatured) */
  isHot?: boolean;
  /** Sản phẩm nổi bật / Best-seller trên trang chủ */
  isFeatured: boolean;
  /** Trạng thái kinh doanh */
  isActive: boolean;
  /** Thời điểm tạo bản ghi trên MongoDB (ERD Bảng 2.3: product.created_at) */
  createdAt?: string;
  /** Thời điểm cập nhật gần nhất */
  updatedAt?: string;
}

/** Bí danh thuận tiện tương đương với Product */
export type Perfume = Product;

/** Bí danh thuận tiện tương đương với PerfumeVariant */
export type ProductVariant = PerfumeVariant;

/**
 * Hàm chuẩn hóa đối tượng Nước hoa từ API / Mock đảm bảo cấu trúc Olfactory Pyramid đầy đủ
 */
export function normalizeProduct(raw: Partial<Product>): Product {
  const scent = (raw.scentNotes as Record<string, unknown> | undefined) || {};
  const top = Array.isArray(scent['top']) ? (scent['top'] as string[]) : Array.isArray(scent['topNotes']) ? (scent['topNotes'] as string[]) : [];
  const middle = Array.isArray(scent['middle']) ? (scent['middle'] as string[]) : Array.isArray(scent['heartNotes']) ? (scent['heartNotes'] as string[]) : [];
  const base = Array.isArray(scent['base']) ? (scent['base'] as string[]) : Array.isArray(scent['baseNotes']) ? (scent['baseNotes'] as string[]) : [];

  return {
    id: raw.id || '',
    name: raw.name || '',
    slug: raw.slug || (raw.name ? raw.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') : ''),
    brandId: raw.brandId || '',
    brand: raw.brand || '',
    categoryId: raw.categoryId || '',
    concentration: raw.concentration || 'EDP',
    gender: raw.gender || 'Unisex',
    origin: raw.origin || 'France',
    releaseYear: raw.releaseYear,
    perfumer: raw.perfumer,
    scentFamily: Array.isArray(raw.scentFamily) ? raw.scentFamily : [],
    scentNotes: {
      top,
      middle,
      base,
      topNotes: top,
      heartNotes: middle,
      baseNotes: base,
    },
    description: raw.description || '',
    thumbnail: raw.thumbnail || '',
    images: Array.isArray(raw.images) ? raw.images : [],
    productImages: Array.isArray(raw.productImages)
      ? [...raw.productImages].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
      : Array.isArray(raw.images)
        ? raw.images.map((link, idx) => ({
            id: `${raw.id || 'IMG'}-${idx + 1}`,
            link,
            isPrimary: link === raw.thumbnail || idx === 0,
            sortOrder: idx,
          }))
        : [],
    originalVolumeMl: raw.originalVolumeMl || 100,
    fullboxPrice: raw.fullboxPrice || 0,
    variants: Array.isArray(raw.variants) ? raw.variants : [],
    rating: typeof raw.rating === 'number' ? raw.rating : 0,
    reviewCount: typeof raw.reviewCount === 'number' ? raw.reviewCount : 0,
    soldCount: typeof raw.soldCount === 'number' ? raw.soldCount : 0,
    isHot: Boolean(raw.isHot ?? raw.isFeatured),
    isFeatured: Boolean(raw.isHot ?? raw.isFeatured),
    isActive: raw.isActive !== false,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

