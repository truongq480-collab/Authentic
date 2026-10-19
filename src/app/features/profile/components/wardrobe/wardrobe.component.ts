/**
 * @file wardrobe.component.ts
 * @description Component quản lý Tủ Hương & Bản Đồ Khứu Giác Cá Nhân (Fragrance Wardrobe & Olfactory DNA)
 * dành riêng cho Thượng Khách VIP tại L'Élixir Haute Parfumerie.
 *
 * Tính năng chính:
 * - 3 Chỉ số nhanh: Tủ hương sở hữu (8 chai), Ước tính giá trị (34.850.000₫), Hương chữ ký (BR540 Extrait 42%).
 * - Lịch hẹn trải nghiệm đã xác nhận tại Salon Privé (Đồng Khởi) với Nose Sommelier Jean-Paul Vũ.
 * - Bản đồ khứu giác Olfactory DNA với biểu đồ mạng nhện SVG Radar đa chiều & phân tích tỷ lệ nhóm hương.
 * - Kệ hương kỹ thuật số (Virtual Shelf) với mô phỏng mức tinh chất nước hoa còn lại (~ml / ~%) trong chai & ống decant.
 * - Bộ lọc danh mục tủ hương: Tất cả (8), Ban ngày & Công sở (3), Dạ tiệc & Hẹn hò (3), Mùa hè tươi mát (2).
 * - Gợi ý phối lớp độc quyền (Scent Layering Formula #LXR-LAYER-01: Santal 33 + Lost Cherry).
 * - Modal ghi chép cảm hương & Modal thêm chai ngoài vào bộ sưu tập cá nhân.
 */

import {
  Component,
  ChangeDetectionStrategy,
  signal,
  computed,
  inject,
  output,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { WardrobeItem, WardrobeCategoryKey } from '../../models/profile.model';
import { CartService } from '../../../../core/services/cart.service';
import { MOCK_PERFUMES } from '../../../../mock-data/perfumes.mock';

export interface UpcomingAppointment {
  id: string;
  dateTime: string;
  durationNotice: string;
  locationName: string;
  locationAddress: string;
  sommelierName: string;
  sommelierRole: string;
  sommelierDiploma: string;
  sommelierInitials: string;
  experienceDesc: string;
}

@Component({
  selector: 'app-profile-wardrobe',
  imports: [CommonModule, FormsModule],
  templateUrl: './wardrobe.component.html',
  styleUrl: './wardrobe.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WardrobeComponent {
  private readonly cartService = inject(CartService);

  /** Thông báo Toast gửi lên component cha */
  readonly toastNotify = output<string>();

  /** Tab phân loại kệ hương kỹ thuật số */
  readonly selectedCategory = signal<WardrobeCategoryKey>('all');

  /** Trạng thái mở rộng danh sách xem toàn bộ chai */
  readonly isExpanded = signal<boolean>(false);

  /** Trạng thái mở modal thêm chai ngoài */
  readonly isAddModalOpen = signal<boolean>(false);

  /** Trạng thái mở modal ghi chép cảm hương */
  readonly isNoteModalOpen = signal<boolean>(false);

  /** Chai nước hoa đang được mở để ghi chép cảm hương */
  readonly activeItemForNote = signal<WardrobeItem | null>(null);

  /** Nội dung ghi chú tạm thời trong modal */
  readonly currentNoteInput = signal<string>('');

  /** Form thêm chai mới ngoài hệ thống */
  readonly externalPerfumeForm = signal({
    brand: '',
    name: '',
    volumeMl: 100,
    remainingMl: 100,
    category: 'day_office' as WardrobeCategoryKey,
    note: '',
  });

  /** Dữ liệu lịch hẹn tại Salon Privé */
  readonly appointment = signal<UpcomingAppointment | null>({
    id: 'APT-PRIV-2025-0524',
    dateTime: '15:30 - Thứ Bảy, 24/05/2025',
    durationNotice: 'Thời lượng dự kiến: 90 phút riêng tư',
    locationName: 'Salon Đồng Khởi - TP. Hồ Chí Minh',
    locationAddress: 'Số 88 Đồng Khởi, Bến Nghé, Quận 1',
    sommelierName: 'Jean-Paul Vũ',
    sommelierRole: 'Nose Sommelier độc quyền',
    sommelierDiploma: 'Master Grasse Diploma',
    sommelierInitials: 'JP',
    experienceDesc:
      'Thử nghiệm 12 hợp âm nốt hương Trầm Hương Oud & Hoa Huệ trắng Private Reserve; Thưởng thức Champagne Pháp ướp lạnh trong phòng thẩm hương cách âm.',
  });

  /** Danh mục 8 chai nước hoa trong bộ sưu tập thượng khách */
  readonly wardrobeItems = signal<WardrobeItem[]>([
    {
      id: 'w-br540',
      name: 'Baccarat Rouge 540 Extrait',
      brand: 'Maison Francis Kurkdjian',
      notes: 'Hạnh nhân đắng, Hoa nhài Grandiflorum, Hổ phách, Xạ hương gỗ.',
      badge: 'Fullbox 70ml',
      tag: 'Chữ ký cá nhân',
      category: 'evening_dating',
      rating: 4.8,
      volumeMl: 70,
      remainingMl: 50,
      percentRemaining: 71,
      liquidColor: 'primary',
      personalNote:
        'Mùi nồng ấm, bám tỏa cực khủng. Hợp áo cashmere hoặc dạ tiệc se lạnh. Xịt tối đa 2 phát.',
      acquiredDate: '18/11/2023',
      batchCode: 'Flacon #0981',
      isDecant: false,
      actionLabel: 'Ghi chép cảm hương',
    },
    {
      id: 'w-santal33',
      name: 'Santal 33 Eau de Parfum',
      brand: 'Le Labo Fragrances',
      notes:
        'Gỗ đàn hương Úc, Tuyết tùng, Bạch đậu khấu, Hoa diên vĩ, Giấy cói da thuộc.',
      badge: 'Chiết 10ml Lab',
      tag: 'Công sở hàng ngày',
      category: 'day_office',
      rating: 5.0,
      volumeMl: 10,
      remainingMl: 6,
      percentRemaining: 60,
      liquidColor: 'secondary',
      personalNote:
        'Mùi gỗ nồng ấm công sở, khô ráo rất thanh lịch. Dùng họp bàn dự án quan trọng tạo phong thái uy tín.',
      acquiredDate: '05/01/2024',
      batchCode: 'Chiết chân không',
      isDecant: true,
      actionLabel: 'Đặt refill chiết thêm',
    },
    {
      id: 'w-lostcherry',
      name: 'Lost Cherry Eau de Parfum',
      brand: 'Tom Ford Private Blend',
      notes:
        'Anh đào đen ngâm rượu Liqueur, Hạnh nhân đắng, Đậu Tonka, Gỗ đàn hương.',
      badge: 'Fullbox 50ml',
      tag: 'Gourmand Club',
      category: 'evening_dating',
      rating: 4.9,
      volumeMl: 50,
      remainingMl: 38,
      percentRemaining: 76,
      liquidColor: 'error',
      personalNote:
        'Vị quả anh đào ngâm rượu ngọt lịm hẹn hò speakeasy bar. Cực hợp layer cùng Santal 33.',
      acquiredDate: '14/02/2024',
      batchCode: 'Quà tặng VIP',
      isDecant: false,
      actionLabel: 'Ghi chép cảm hương',
    },
    {
      id: 'w-elysium',
      name: 'Elysium Parfum Cologne',
      brand: 'Roja Parfums Haute Parfumerie',
      notes:
        'Bưởi chùm, Chanh vàng, Lý chua đen, Cỏ hương bài vetiver, Long diên hương.',
      badge: 'Chiết 10ml Lab',
      tag: 'Mùa hè & Resort',
      category: 'summer_fresh',
      rating: 4.7,
      volumeMl: 10,
      remainingMl: 8,
      percentRemaining: 80,
      liquidColor: 'tertiary',
      personalNote:
        'Cam bưởi thanh mát tiệc ngoài trời, giải nhiệt nắng nóng Sài Gòn mà không hề bị đại trà.',
      acquiredDate: '29/03/2024',
      batchCode: 'Chiết thủy tinh UV',
      isDecant: true,
      actionLabel: 'Đặt refill chiết thêm',
    },
    {
      id: 'w-angelsshare',
      name: "Angels' Share Eau de Parfum",
      brand: 'Kilian Paris',
      notes: 'Rượu Cognac ủ thùng sồi, Quế cay, Đậu Tonka & Vani.',
      badge: 'Chiết 10ml Lab',
      tag: 'The Liquors',
      category: 'evening_dating',
      rating: 4.9,
      volumeMl: 10,
      remainingMl: 7,
      percentRemaining: 70,
      liquidColor: 'primary',
      personalNote:
        'Ly cognac ấm nồng quyến rũ cho đêm tiệc gala cuối năm. Vị quế và vani lưu hương trên áo khoác dạ.',
      acquiredDate: '12/12/2023',
      batchCode: 'Chiết chân không',
      isDecant: true,
      actionLabel: 'Đặt refill chiết thêm',
    },
    {
      id: 'w-blanche',
      name: 'Blanche Eau de Parfum',
      brand: 'Byredo Parfums',
      notes: 'Hoa hồng trắng thanh khiết, Aldehyde, Xạ hương sạch.',
      badge: 'Fullbox 100ml',
      tag: 'Pure & Clean',
      category: 'day_office',
      rating: 4.8,
      volumeMl: 100,
      remainingMl: 85,
      percentRemaining: 85,
      liquidColor: 'secondary',
      personalNote:
        'Mùi thơm khăn bông mới giặt dưới nắng mai. Dùng vào những buổi sáng thanh bình cà phê đọc sách.',
      acquiredDate: '10/01/2024',
      batchCode: 'Flacon #1240',
      isDecant: false,
      actionLabel: 'Ghi chép cảm hương',
    },
    {
      id: 'w-muscravageur',
      name: 'Musc Ravageur',
      brand: 'Frederic Malle',
      notes: 'Nồng nàn, gợi cảm, Hổ phách, Vani Bourbon & Quế.',
      badge: 'Chiết 10ml Lab',
      tag: 'Editions de Parfums',
      category: 'evening_dating',
      rating: 4.9,
      volumeMl: 10,
      remainingMl: 5,
      percentRemaining: 50,
      liquidColor: 'tertiary',
      personalNote:
        'Độ bám tỏa cực kỳ bền bỉ trên 14 tiếng. Mùi xạ hương hoang dại nhưng vô cùng quý tộc.',
      acquiredDate: '15/03/2024',
      batchCode: 'Chiết chân không',
      isDecant: true,
      actionLabel: 'Đặt refill chiết thêm',
    },
    {
      id: 'w-tamdao',
      name: 'Tam Dao Eau de Parfum',
      brand: 'Diptyque Paris',
      notes: 'Gỗ đàn hương Goa, Tuyết tùng & Bách bổng bềnh.',
      badge: 'Fullbox 75ml',
      tag: 'Hương Rừng Đông Dương',
      category: 'day_office',
      rating: 4.8,
      volumeMl: 75,
      remainingMl: 40,
      percentRemaining: 53,
      liquidColor: 'primary',
      personalNote:
        'Nốt đàn hương thiền tịnh, giúp tinh thần tĩnh lặng tập trung làm việc và suy ngẫm.',
      acquiredDate: '20/04/2024',
      batchCode: 'Flacon #0512',
      isDecant: false,
      actionLabel: 'Ghi chép cảm hương',
    },
  ]);

  /**
   * Danh sách hiển thị trên kệ sau khi áp dụng lọc danh mục và trạng thái mở rộng
   */
  readonly filteredItems = computed<WardrobeItem[]>(() => {
    const list = this.wardrobeItems();
    const cat = this.selectedCategory();
    const isExp = this.isExpanded();

    let filtered = list;
    if (cat !== 'all') {
      filtered = list.filter((i) => i.category === cat);
    }

    // Nếu đang ở tab 'all' và chưa mở rộng thì hiển thị 4 chai đầu
    if (cat === 'all' && !isExp) {
      return filtered.slice(0, 4);
    }
    return filtered;
  });

  /**
   * Chuyển tab lọc danh mục
   */
  setCategory(cat: WardrobeCategoryKey): void {
    this.selectedCategory.set(cat);
  }

  /**
   * Đảo trạng thái xem thêm các chai trong bộ sưu tập
   */
  toggleExpand(): void {
    this.isExpanded.update((v) => !v);
  }

  /**
   * Mở modal thêm chai ngoài
   */
  openAddModal(): void {
    this.isAddModalOpen.set(true);
  }

  /**
   * Đóng modal thêm chai ngoài
   */
  closeAddModal(): void {
    this.isAddModalOpen.set(false);
  }

  /**
   * Lưu chai ngoài vào danh sách
   */
  saveExternalPerfume(): void {
    const form = this.externalPerfumeForm();
    if (!form.brand.trim() || !form.name.trim()) {
      this.toastNotify.emit('Vui lòng nhập tên thương hiệu và tên nước hoa!');
      return;
    }

    const newItem: WardrobeItem = {
      id: 'w-ext-' + Date.now(),
      name: form.name.trim(),
      brand: form.brand.trim(),
      notes: form.note.trim() || 'Bộ sưu tập cá nhân ngoài hệ thống',
      badge: `Sở hữu ${form.volumeMl}ml`,
      tag: 'Chai bổ sung ngoài',
      category: form.category,
      rating: 5.0,
      volumeMl: form.volumeMl,
      remainingMl: form.remainingMl,
      percentRemaining: Math.round((form.remainingMl / form.volumeMl) * 100),
      liquidColor: 'primary',
      personalNote: form.note.trim() || 'Chai sưu tầm riêng của quý khách.',
      acquiredDate: new Date().toLocaleDateString('vi-VN'),
      batchCode: 'Bộ sưu tập riêng',
      isDecant: form.volumeMl <= 20,
      actionLabel: 'Ghi chép cảm hương',
    };

    this.wardrobeItems.update((items) => [newItem, ...items]);
    this.closeAddModal();
    this.toastNotify.emit(`Đã thêm "${newItem.name}" vào Tủ Hương Cá Nhân thành công!`);

    // Reset form
    this.externalPerfumeForm.set({
      brand: '',
      name: '',
      volumeMl: 100,
      remainingMl: 100,
      category: 'day_office',
      note: '',
    });
  }

  /**
   * Mở modal ghi chép cảm hương cho một chai
   */
  openNoteModal(item: WardrobeItem): void {
    this.activeItemForNote.set(item);
    this.currentNoteInput.set(item.personalNote || '');
    this.isNoteModalOpen.set(true);
  }

  /**
   * Đóng modal ghi chép
   */
  closeNoteModal(): void {
    this.isNoteModalOpen.set(false);
    this.activeItemForNote.set(null);
  }

  /**
   * Lưu ghi chép cảm hương
   */
  savePersonalNote(): void {
    const item = this.activeItemForNote();
    if (!item) return;

    const note = this.currentNoteInput().trim();
    this.wardrobeItems.update((items) =>
      items.map((i) => (i.id === item.id ? { ...i, personalNote: note } : i))
    );
    this.closeNoteModal();
    this.toastNotify.emit(`Đã cập nhật ghi chép cảm hương cho "${item.name}"!`);
  }

  /**
   * Xử lý hành động trên từng thẻ: Đặt refill hoặc Ghi chép
   */
  handleCardAction(item: WardrobeItem): void {
    if (item.actionLabel === 'Đặt refill chiết thêm') {
      const product =
        MOCK_PERFUMES.find((p) => p.name.includes(item.name.slice(0, 8))) ||
        MOCK_PERFUMES[0];
      const variant =
        product.variants.find((v) => v.volumeMl === 10) || product.variants[0];
      this.cartService.addItem(product, variant, 1);
      this.toastNotify.emit(
        `Đã thêm flacon chiết 10ml refill cho "${item.name}" vào giỏ hàng!`
      );
    } else {
      this.openNoteModal(item);
    }
  }

  /**
   * Đổi giờ hẹn
   */
  rescheduleAppointment(): void {
    this.toastNotify.emit('Chuyên viên Concierge sẽ liên hệ hỗ trợ đổi lịch trong vòng 15 phút.');
  }

  /**
   * Xem chỉ đường
   */
  viewDirections(): void {
    window.open('https://maps.google.com/?q=88+Dong+Khoi+Ben+Nghe+District+1+HCMC', '_blank');
  }

  /**
   * Hủy lịch hẹn
   */
  cancelAppointment(): void {
    if (confirm('Quý khách có chắc chắn muốn hủy lịch hẹn thử hương tại Salon Privé Đồng Khởi?')) {
      this.appointment.set(null);
      this.toastNotify.emit('Đã hủy lịch hẹn thử hương thành công.');
    }
  }

  /**
   * Nhắn tin cho Sommelier
   */
  messageSommelier(): void {
    this.toastNotify.emit('Đã mở kênh kết nối tin nhắn trực tiếp với Nose Sommelier Jean-Paul Vũ.');
  }

  /**
   * Đặt lịch hẹn mới tại Salon
   */
  bookNewAppointment(branch: string): void {
    this.toastNotify.emit(`Đã ghi nhận yêu cầu đặt lịch Salon Privé tại chi nhánh ${branch}. Concierge VIP sẽ liên hệ xác nhận giờ!`);
  }
}
