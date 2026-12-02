import { GiftBoxType } from '../../../core/models/order.model';

export interface CuratedGiftBoxConfig {
  id: string;
  title: string;
  occasionLabel: string;
  subtitle: string;
  description: string;
  /** Danh sách ID sản phẩm ưu tiên trong MongoDB */
  preferredProductIds: string[];
  /** Loại hộp mặc định khi thêm vào giỏ */
  defaultBox: GiftBoxType;
  /** Dịp thiệp chúc mặc định */
  defaultOccasion: string;
}

export interface GiftOccasionOption {
  code: string;
  label: string;
}

export interface GiftCraftPillar {
  index: string;
  title: string;
  description: string;
}

export const GIFT_OCCASION_OPTIONS: GiftOccasionOption[] = [
  { code: 'BIRTHDAY', label: 'Sinh nhật' },
  { code: 'ANNIVERSARY', label: 'Kỷ niệm' },
  { code: 'ROMANCE', label: 'Tình yêu' },
  { code: 'GRATITUDE', label: 'Tri ân & Đối tác' },
];

export const CURATED_GIFT_BOXES: CuratedGiftBoxConfig[] = [
  {
    id: 'gift-trio-iconic',
    title: 'Hộp Quà Khám Phá Kinh Điển',
    occasionLabel: 'Tặng Sinh Nhật • Người Mới Bắt Đầu',
    subtitle: '3 ống chiết 10ml được yêu thích nhất tại phòng lab',
    description:
      'Sự cân bằng hoàn hảo giữa hổ phách khoáng đạt, gỗ đàn hương ấm áp và xạ hương da thịt sạch sẽ — an toàn để tặng mà vẫn giàu dấu ấn cá nhân.',
    preferredProductIds: ['PROD-MFK-BR540-EXT', 'PROD-LELABO-S33', 'PROD-LELABO-A13'],
    defaultBox: 'bespoke_lacquer',
    defaultOccasion: 'BIRTHDAY',
  },
  {
    id: 'gift-trio-gentleman',
    title: 'Hộp Quà Bản Lĩnh Quý Ông',
    occasionLabel: 'Tặng Đối Tác • Nam Tính & Trầm Ấm',
    subtitle: '3 ống chiết 10ml gỗ khói, cam chanh và mật ong thuốc lá',
    description:
      'Dành cho những dịp trang trọng: khởi đầu tươi sáng từ dứa khói Aventus, đi sâu vào trầm hương quý phái Oud Wood và khép lại bằng mật ong ấm nồng của Naxos.',
    preferredProductIds: ['PROD-CREED-AVENTUS', 'PROD-TF-OUDWOOD', 'PROD-XERJOFF-NAXOS'],
    defaultBox: 'bespoke_lacquer',
    defaultOccasion: 'GRATITUDE',
  },
  {
    id: 'gift-trio-evening',
    title: 'Hộp Quà Dạ Tiệc & Kỷ Niệm',
    occasionLabel: 'Tặng Kỷ Niệm • Lãng Mạn & Quyến Rũ',
    subtitle: '3 ống chiết 10ml rượu cognac, hổ phách và gỗ đàn hương',
    description:
      'Tuyển tập dành riêng cho những buổi tối se lạnh: ngọt ngào men rượu gỗ sồi Angels\' Share, rực rỡ sắc hổ phách Baccarat 540 và tĩnh tại đàn hương Tam Dao.',
    preferredProductIds: ['PROD-KILIAN-ANGELS-SHARE', 'PROD-MFK-BR540-EXT', 'PROD-DIPTYQUE-TAMDAO'],
    defaultBox: 'bespoke_lacquer',
    defaultOccasion: 'ANNIVERSARY',
  },
];

export const GIFT_CRAFT_PILLARS: GiftCraftPillar[] = [
  {
    index: '01',
    title: 'Hộp Cứng Lót Nhung & Niêm Phong Sáp Đỏ',
    description:
      'Mỗi bộ 3 ống chiết được cố định trong khuôn nhung đen chống sốc, bọc giấy nến thơm dịu và đóng dấu sáp đỏ thủ công trước khi rời salon.',
  },
  {
    index: '02',
    title: 'Thiệp Chúc Viết Tay Theo Yêu Cầu',
    description:
      'Đội ngũ tư vấn ghi tay lời chúc của bạn lên thiệp giấy mỹ thuật 350gsm bằng mực nâu đồng cổ điển — hoàn toàn miễn phí kèm mọi bộ quà tặng.',
  },
  {
    index: '03',
    title: 'Giao Hỏa Tốc Bảo Quản Nhiệt Độ Ổn Định',
    description:
      'Giao tận tay trong 2 giờ tại nội thành TP.HCM & Hà Nội, hoặc đóng gói chống sốc hai lớp gửi chuyển phát nhanh toàn quốc.',
  },
];
