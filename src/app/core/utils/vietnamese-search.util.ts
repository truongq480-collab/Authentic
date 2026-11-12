/**
 * @file vietnamese-search.util.ts
 * @description Bộ công cụ xử lý tìm kiếm tiếng Việt thông minh cho Authentic Haute Parfumerie:
 * - Khử dấu tiếng Việt chuẩn xác (Accent-insensitive matching).
 * - Hỗ trợ gõ tiếng Việt có dấu, không dấu, viết tắt, và từ khóa tương đương.
 * - Nhận diện ngữ nghĩa tiếng Việt: "nam", "nữ", "nước hoa nam", "nước hoa nữ", "chiết", "fullbox".
 * - Tìm kiếm đa trường: Tên nước hoa, Thương hiệu, Nốt hương (Top, Heart, Base), Mô tả sản phẩm.
 */

import { Product } from '../models/product.model';

/**
 * Loại bỏ dấu tiếng Việt và chuẩn hóa về dạng chữ thường không dấu
 * Ví dụ: "Gỗ đàn hương Úc" -> "go dan huong uc"
 */
export function removeVietnameseTones(str: string): string {
  if (!str) return '';
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .trim();
}

/**
 * Kiểm tra xem chuỗi nguồn (target) có chứa từ khóa tìm kiếm (query) hay không,
 * hỗ trợ cả so sánh nguyên bản có dấu và so sánh không dấu (Accent-insensitive).
 */
export function matchVietnamese(target?: string | null, query?: string | null): boolean {
  if (!target || !query) return false;

  const tLower = target.toLowerCase();
  const qLower = query.toLowerCase().trim();

  if (!qLower) return true;

  // 1. So sánh trực tiếp nguyên bản (có dấu hoặc không dấu)
  if (tLower.includes(qLower)) {
    return true;
  }

  // 2. So sánh sau khi đã chuẩn hóa khử toàn bộ dấu tiếng Việt
  const tNorm = removeVietnameseTones(target);
  const qNorm = removeVietnameseTones(query);

  return tNorm.includes(qNorm);
}

/**
 * Tạo biểu thức chính quy (RegExp) tương thích tiếng Việt có dấu và không dấu
 * Dùng cho truy vấn MongoDB hoặc lọc văn bản động
 */
export function buildVietnameseRegex(term: string): RegExp {
  const charMap: Record<string, string> = {
    a: '[aàáảãạăằắẳẵặâầấẩẫậ]',
    d: '[dđ]',
    e: '[eèéẻẽẹêềếểễệ]',
    i: '[iìíỉĩị]',
    o: '[oòóỏõọôồốổỗộơờớởỡợ]',
    u: '[uùúủũụưừứửữự]',
    y: '[yỳýỷỹỵ]',
  };

  const unaccented = removeVietnameseTones(term);
  let pattern = '';

  for (const ch of unaccented) {
    if (charMap[ch]) {
      pattern += charMap[ch];
    } else {
      pattern += ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }
  }

  return new RegExp(pattern, 'i');
}

/**
 * Bộ kiểm tra thông minh một sản phẩm có khớp với từ khóa tìm kiếm tiếng Việt hay không.
 * Xử lý thông minh các trường hợp:
 * - Gõ "nước hoa" / "nuoc hoa"
 * - Gõ "nước hoa nam" / "nam" / "men"
 * - Gõ "nước hoa nữ" / "nữ" / "nu" / "women"
 * - Gõ "chiết" / "chiet" / "decant"
 * - Gõ nốt hương tiếng Việt: "hoa hồng", "gỗ đàn hương", "trầm hương", "vani", "hổ phách", "xạ hương", v.v.
 */
export function isProductMatchSearch(product: Product, rawQuery: string): boolean {
  if (!rawQuery || !rawQuery.trim()) return true;

  const queryTrimmed = rawQuery.trim();
  const queryNorm = removeVietnameseTones(queryTrimmed);

  // 1. Trường hợp người dùng gõ từ khóa chỉ chứa "nước hoa" / "nuoc hoa" / "perfume"
  if (queryNorm === 'nuoc hoa' || queryNorm === 'nuoc hoa cao cap' || queryNorm === 'perfume') {
    return true;
  }

  // 2. Nhận diện ngữ nghĩa phân loại Giới tính bằng tiếng Việt
  const isMaleQuery =
    queryNorm === 'nam' ||
    queryNorm === 'nuoc hoa nam' ||
    queryNorm === 'cho nam' ||
    queryNorm === 'men';
  if (isMaleQuery) {
    return product.gender === 'Men' || product.gender === 'Unisex';
  }

  const isFemaleQuery =
    queryNorm === 'nu' ||
    queryNorm === 'nuoc hoa nu' ||
    queryNorm === 'cho nu' ||
    queryNorm === 'women';
  if (isFemaleQuery) {
    return product.gender === 'Women' || product.gender === 'Unisex';
  }

  const isUnisexQuery =
    queryNorm === 'unisex' ||
    queryNorm === 'nam nu' ||
    queryNorm === 'nuoc hoa unisex';
  if (isUnisexQuery) {
    return product.gender === 'Unisex';
  }

  // 3. Nhận diện ngữ nghĩa Dung tích / Định dạng chiết
  const isDecantQuery =
    queryNorm === 'chiet' ||
    queryNorm === 'nuoc hoa chiet' ||
    queryNorm === 'decant' ||
    queryNorm === 'mau thu';
  if (isDecantQuery) {
    return (
      Array.isArray(product.variants) &&
      product.variants.some((v) => v.isDecant || (v.volumeMl && v.volumeMl <= 20))
    );
  }

  const isFullboxQuery =
    queryNorm === 'fullbox' ||
    queryNorm === 'full box' ||
    queryNorm === 'nguyen seal' ||
    queryNorm === 'chai full';
  if (isFullboxQuery) {
    return product.fullboxPrice > 0;
  }

  // 4. Nếu truy vấn có tiền tố "nước hoa ...", lọc bỏ tiền tố để tìm phần từ khóa cốt lõi
  let cleanQuery = queryTrimmed;
  if (queryNorm.startsWith('nuoc hoa ')) {
    cleanQuery = queryTrimmed.slice(9).trim();
  }

  // 5. Kiểm tra đa trường (Tên, Thương hiệu, Nốt hương, Mô tả, Nồng độ, Xuất xứ)
  // Tên sản phẩm & Thương hiệu
  if (matchVietnamese(product.name, cleanQuery) || matchVietnamese(product.brand, cleanQuery)) {
    return true;
  }

  // Nốt hương (Top, Heart, Base)
  const allNotes: string[] = [
    ...(product.scentNotes?.top || []),
    ...(product.scentNotes?.middle || []),
    ...(product.scentNotes?.base || []),
    ...(product.scentNotes?.topNotes || []),
    ...(product.scentNotes?.heartNotes || []),
    ...(product.scentNotes?.baseNotes || []),
  ];

  if (allNotes.some((note) => matchVietnamese(note, cleanQuery))) {
    return true;
  }

  // Nhóm hương (Scent Family)
  if (
    Array.isArray(product.scentFamily) &&
    product.scentFamily.some((fam) => matchVietnamese(fam, cleanQuery))
  ) {
    return true;
  }

  // Mô tả sản phẩm
  if (product.description && matchVietnamese(product.description, cleanQuery)) {
    return true;
  }

  // Nồng độ & Xuất xứ
  if (matchVietnamese(product.concentration, cleanQuery) || matchVietnamese(product.origin, cleanQuery)) {
    return true;
  }

  // 6. Tìm kiếm theo từng từ ghép (Multi-token matching)
  // Ví dụ người dùng gõ "le labo go" hoặc "creed hoa hong"
  const tokens = removeVietnameseTones(cleanQuery).split(/\s+/).filter(Boolean);
  if (tokens.length > 1) {
    const searchableText = removeVietnameseTones(
      [
        product.name,
        product.brand,
        ...allNotes,
        product.description || '',
        product.gender,
        product.concentration,
      ].join(' ')
    );

    const allTokensMatch = tokens.every((token) => searchableText.includes(token));
    if (allTokensMatch) {
      return true;
    }
  }

  return false;
}
