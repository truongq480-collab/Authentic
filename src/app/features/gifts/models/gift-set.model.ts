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

export const GIFT_CRAFT_PILLARS: GiftCraftPillar[] = [
  {
    index: '01',
    title: 'Hộp Cứng Lót Nhung & Niêm Phong Sáp Đỏ',
    description:
      'Mỗi bộ quà tặng Discovery được bảo vệ trong khuôn chống sốc chuẩn salon, bọc giấy nến thơm dịu và đóng dấu sáp đỏ thủ công trước khi rời boutique.',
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
