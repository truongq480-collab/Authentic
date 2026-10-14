/**
 * @file brands.mock.ts
 * @description Danh sách các nhà hương Niche và Haute Parfumerie lừng danh thế giới.
 */

export interface BrandInfo {
  id: string;
  name: string;
  slug: string;
  country: string;
  foundedYear: number;
  description: string;
  logoText: string;
  isFeatured: boolean;
  bannerImage: string;
}

export const MOCK_BRANDS: BrandInfo[] = [
  {
    id: 'BRAND-MFK',
    name: 'Maison Francis Kurkdjian',
    slug: 'maison-francis-kurkdjian',
    country: 'Pháp (Paris)',
    foundedYear: 2009,
    description: 'Biểu tượng của nghệ thuật nước hoa Pháp đương đại, sáng lập bởi bậc thầy nước hoa Francis Kurkdjian với siêu phẩm huyền thoại Baccarat Rouge 540.',
    logoText: 'Maison Francis Kurkdjian Paris',
    isFeatured: true,
    bannerImage: 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?q=80&w=1200&auto=format&fit=crop',
  },
  {
    id: 'BRAND-LELABO',
    name: 'Le Labo',
    slug: 'le-labo',
    country: 'Mỹ (New York)',
    foundedYear: 2006,
    description: 'Thương hiệu nước hoa thủ công tôn vinh phong cách tối giản mộc mạc Wabi-Sabi, nổi danh toàn cầu với phong cách pha chế tươi và dòng hương Santal 33, Another 13.',
    logoText: 'LE LABO Fragrances',
    isFeatured: true,
    bannerImage: 'https://images.unsplash.com/photo-1547887537-6158d64c35b3?q=80&w=1200&auto=format&fit=crop',
  },
  {
    id: 'BRAND-TOMFORD',
    name: 'Tom Ford',
    slug: 'tom-ford',
    country: 'Mỹ (New York)',
    foundedYear: 2005,
    description: 'Dòng Private Blend đỉnh cao của sự quyến rũ, xa hoa và quyền lực với những nốt hương trầm độc bản như Oud Wood, Tobacco Vanille, Lost Cherry.',
    logoText: 'TOM FORD PRIVATE BLEND',
    isFeatured: true,
    bannerImage: 'https://images.unsplash.com/photo-1523293182086-7651a899d37f?q=80&w=1200&auto=format&fit=crop',
  },
  {
    id: 'BRAND-CREED',
    name: 'Creed',
    slug: 'creed',
    country: 'Pháp / Anh',
    foundedYear: 1760,
    description: 'Nhà chế tác nước hoa quý tộc hoàng gia với lịch sử hơn 260 năm, nổi tiếng với kỹ thuật truyền thống Millésime và biểu tượng của sự thành đạt Aventus.',
    logoText: 'CREED 1760',
    isFeatured: true,
    bannerImage: 'https://images.unsplash.com/photo-1594035910387-fea47794261f?q=80&w=1200&auto=format&fit=crop',
  },
  {
    id: 'BRAND-KILIAN',
    name: 'Kilian Paris',
    slug: 'kilian-paris',
    country: 'Pháp (Paris)',
    foundedYear: 2007,
    description: 'Kế thừa tinh hoa từ dòng họ rượu Hennessy danh giá, tạo nên những kiệt tác mùi hương quyến rũ nồng nàn men say như Angels\' Share, Black Phantom.',
    logoText: 'KILIAN PARIS',
    isFeatured: true,
    bannerImage: 'https://images.unsplash.com/photo-1616949755610-8c9bbc08f138?q=80&w=1200&auto=format&fit=crop',
  },
  {
    id: 'BRAND-DIOR',
    name: 'Dior',
    slug: 'dior',
    country: 'Pháp (Paris)',
    foundedYear: 1946,
    description: 'Nhà mốt Haute Couture huyền thoại nước Pháp với những tuyệt tác mùi hương chinh phục hàng triệu người hâm mộ như Sauvage Elixir, Gris Dior.',
    logoText: 'DIOR PARFUMS',
    isFeatured: true,
    bannerImage: 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?q=80&w=1200&auto=format&fit=crop',
  },
  {
    id: 'BRAND-CHANEL',
    name: 'Chanel',
    slug: 'chanel',
    country: 'Pháp (Paris)',
    foundedYear: 1910,
    description: 'Biểu tượng trường tồn của vẻ đẹp thanh lịch và đẳng cấp vượt thời gian với Bleu de Chanel, Chanel No.5, Coromandel.',
    logoText: 'CHANEL PARIS',
    isFeatured: false,
    bannerImage: 'https://images.unsplash.com/photo-1547887537-6158d64c35b3?q=80&w=1200&auto=format&fit=crop',
  },
  {
    id: 'BRAND-ROJA',
    name: 'Roja Parfums',
    slug: 'roja-parfums',
    country: 'Anh (London)',
    foundedYear: 2011,
    description: 'Được mệnh danh là thương hiệu nước hoa xa xỉ bậc nhất hành tinh của Master Perfumer Roja Dove, sử dụng những nguyên liệu quý hiếm đắt đỏ bậc nhất.',
    logoText: 'ROJA PARFUMS',
    isFeatured: false,
    bannerImage: 'https://images.unsplash.com/photo-1523293182086-7651a899d37f?q=80&w=1200&auto=format&fit=crop',
  },
];
