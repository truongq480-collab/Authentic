/**
 * @file decant.constant.ts
 * @description UI Constants & Master data cho phân hệ Decant Privé Atelier
 */

import {
  DiscoveryCoffretSet,
  RefillProduct,
  SkinTesterOption,
  FragranceFamilySample,
  DecantReview,
} from '../models/decant.model';

export const COFFRET_SETS: DiscoveryCoffretSet[] = [];

export const REFILL_PRODUCTS: RefillProduct[] = [];

export const SKIN_TESTER_OPTIONS: SkinTesterOption[] = [
  {
    id: 'TESTER-VIAL-2ML',
    name: 'Vial Thử Nghiệm 2ml Trên Da',
    sizeLabel: 'Vial Thử 2ml (~35 lần xịt)',
    sprayCountText: '~35 lần xịt',
    durationText: '5 - 7 ngày thẩm hương',
    startingPrice: 160000,
    description:
      'Đủ thử nghiệm trong 5-7 ngày liên tục trên cổ tay và trang phục để cảm nhận độ bám tỏa thực tế theo cơ địa riêng.',
    image:
      'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?q=80&w=800&auto=format&fit=crop',
  },
  {
    id: 'TESTER-TUBE-5ML',
    name: 'Ống Bỏ Túi 5ml Trải Nghiệm',
    sizeLabel: 'Ống 5ml Vòi Vàng (~80 lần xịt)',
    sprayCountText: '~80 lần xịt',
    durationText: '14 ngày làm quen',
    startingPrice: 320000,
    description:
      'Lựa chọn tối ưu cho 14 ngày làm quen mùi hương trước khi kích hoạt chính sách nâng cấp Fullbox hoàn tiền 100%.',
    image:
      'https://images.unsplash.com/photo-1547887537-6158d64c35b3?q=80&w=800&auto=format&fit=crop',
  },
];

export const FRAGRANCE_FAMILY_SAMPLES: FragranceFamilySample[] = [];
