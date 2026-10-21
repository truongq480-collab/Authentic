import { Component, ChangeDetectionStrategy, inject, signal, computed } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { NgOptimizedImage } from '@angular/common';
import { CurrencyVndPipe } from '../../shared/pipes/currency-vnd.pipe';
import { CartService } from '../../core/services/cart.service';
import { ApiService } from '../../core/services/api.service';
import {
  BestsellerProduct,
  CategorySpotlight,
  AtelierCraftPerk,
  BrandShowcaseItem,
  CustomerStory,
  AtelierLogEntry,
  SommelierStep,
  HOME_CRAFT_PERKS,
  HOME_CATEGORIES,
  HOME_BESTSELLERS,
  HOME_BRANDS,
  HOME_CUSTOMER_STORIES,
  TODAY_ATELIER_LOG,
  SOMMELIER_CONVERSATION_STEPS,
} from './models/home.model';

import { Product } from '../../core/models/product.model';

@Component({
  selector: 'app-home',
  imports: [RouterLink, FormsModule, CurrencyVndPipe, NgOptimizedImage],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent {
  private readonly router = inject(Router);
  private readonly cartService = inject(CartService);
  private readonly apiService = inject(ApiService);

  /** URL ảnh Hero Baccarat 540 chính */
  readonly heroMainImage =
    'https://lh3.googleusercontent.com/aida-public/AB6AXuAK3PHaVZSgiBvOtlapoxL_N_0rBcnwUuegIR0ezqRlL43eZJxeJ85rjaGqfy_VAPKOCo6DhSjY6sbp0d9T13AuYCH_iv3zJQwo-iEqJYNmNuZzgOddn_i1X5fiijrsHIC7QOVhLF7ANObzC5klTpihVoQD1kI44B54ffgdo0FztHCIh9dpno5YyeZLn-6EphZGR5I2x0xnTSxe7s0p4SUNoq6puWjGmnkagkA5rBi7VPSvugSe1py4jg';

  /** URL ảnh Hero ống chiết nghệ nhân */
  readonly heroAccentImage =
    'https://lh3.googleusercontent.com/aida-public/AB6AXuAwWnIcgA6qakBOK2_Fy9ESRyU3sKVdnwbqfIdmPYiywqHoufgBsUTCHmBJ-f-uvhEmK1Vka8vcaX5QlrSZtcrklduPx9rB2JKqX0Id3SJ9yoRNln-FVxPdNCyTfCEPc-HtzKdqVZr9bK4jiQf5TVLV84ZK8hMtb82vpb4z0bxHtneXd-KMtaYExq6dBrqvlFlanI0Tz9_8rUzzDqVT84mxEnoZYTiOU0mV4QdVJPbgPfeUiq4fhy0reQ';

  // Dữ liệu tĩnh từ models
  readonly craftPerks: AtelierCraftPerk[] = HOME_CRAFT_PERKS;
  readonly categories: CategorySpotlight[] = HOME_CATEGORIES;
  readonly bestsellersList = signal<BestsellerProduct[]>(HOME_BESTSELLERS);
  readonly brandsList: BrandShowcaseItem[] = HOME_BRANDS;
  readonly atelierLog: AtelierLogEntry = TODAY_ATELIER_LOG;
  readonly customerStories: CustomerStory[] = HOME_CUSTOMER_STORIES;
  readonly sommelierSteps: SommelierStep[] = SOMMELIER_CONVERSATION_STEPS;

  // Trạng thái bộ lọc nhóm hương Bestsellers
  readonly activeFilter = signal<'all' | 'woody' | 'amber' | 'fresh'>('all');

  // Trạng thái danh sách yêu thích
  readonly favorites = signal<Set<string>>(new Set());

  // Trạng thái đăng ký voucher VIP
  readonly emailInput = signal<string>('');
  readonly isVoucherSubscribed = signal<boolean>(false);

  // Toast thông báo thêm giỏ hàng
  readonly toastMessage = signal<string | null>(null);

  // --- 1. BÀN ĐÀM HƯƠNG CÙNG SOMMELIER ---
  readonly sommelierStep = signal<1 | 2 | 3>(1);
  readonly selectedOccasion = signal<'woody' | 'amber' | 'fresh' | null>(null);
  readonly selectedNoteMood = signal<'woody' | 'amber' | 'fresh' | null>(null);

  readonly recommendedPerfume = computed<BestsellerProduct>(() => {
    const list = this.bestsellersList();
    const mood = this.selectedNoteMood() || this.selectedOccasion() || 'amber';
    return list.find((p) => p.scentFamily === mood) || list[0];
  });

  onSelectOccasion(key: 'woody' | 'amber' | 'fresh'): void {
    this.selectedOccasion.set(key);
    this.sommelierStep.set(2);
  }

  onSelectNoteMood(key: 'woody' | 'amber' | 'fresh'): void {
    this.selectedNoteMood.set(key);
    this.sommelierStep.set(3);
  }

  resetSommelier(): void {
    this.selectedOccasion.set(null);
    this.selectedNoteMood.set(null);
    this.sommelierStep.set(1);
  }

  // --- 2. KHAY PHỐI HỘP KHÁM PHÁ 3 CHAI 10ML (BESPOKE COFFRET TRAY) ---
  readonly coffretSlots = signal<(BestsellerProduct | null)[]>([null, null, null]);

  readonly coffretFilledCount = computed<number>(() => {
    return this.coffretSlots().filter(Boolean).length;
  });

  readonly coffretOriginalTotal = computed<number>(() => {
    return this.coffretSlots().reduce((sum, item) => sum + (item?.decantPrice || 0), 0);
  });

  readonly coffretFinalPrice = computed<number>(() => {
    return Math.round(this.coffretOriginalTotal() * 0.85);
  });

  readonly coffretSavings = computed<number>(() => {
    return this.coffretOriginalTotal() - this.coffretFinalPrice();
  });

  /** 3 Bộ Preset gợi ý chuyên biệt theo từng phong cách sống */
  readonly starterPresets = [
    {
      key: 'balanced' as const,
      badge: '🌟 Set 1: Cân Bằng Toàn Diện',
      title: 'Cân Bằng Toàn Diện (Sáng · Chiều · Đêm)',
      desc: 'Aventus (Công sở) + Santal 33 (Cà phê) + Baccarat 540 (Tiệc tối)',
      ids: ['creed-aventus-edp', 'le-labo-santal-33', 'mfk-baccarat-540-extrait'],
    },
    {
      key: 'night' as const,
      badge: '🍷 Set 2: Tiệc Đêm & Hẹn Hò',
      title: 'Tiệc Đêm & Hẹn Hò (Ấm Nồng Quyến Rũ)',
      desc: "Angels' Share (Bar/Hẹn hò) + Oud Wood (Đêm lạnh) + Baccarat 540 (Dạ tiệc)",
      ids: ['kilian-angels-share', 'tom-ford-oud-wood', 'mfk-baccarat-540-extrait'],
    },
    {
      key: 'executive' as const,
      badge: '💼 Set 3: Quý Tộc Doanh Nhân',
      title: 'Quý Tộc Doanh Nhân (Quyền Lực & Đĩnh Đạc)',
      desc: 'Aventus (Đối tác) + Oud Wood (Ký kết) + 1861 Naxos (Tiệc mừng)',
      ids: ['creed-aventus-edp', 'tom-ford-oud-wood', 'xerjoff-naxos-1861'],
    },
  ];

  readonly activePreset = signal<'balanced' | 'night' | 'executive' | null>(null);

  /** Trạng thái thanh thông báo tương tác của khay */
  readonly coffretFeedback = signal<{
    type: 'info' | 'success' | 'warn' | 'remove';
    title: string;
    message: string;
    icon: string;
  }>({
    type: 'info',
    icon: 'tips_and_updates',
    title: 'Khay Khám Phá 3x10ml',
    message: 'Bấm chọn 3 chai bên dưới hoặc kích hoạt nhanh các Set Gợi Ý để nhận ưu đãi giảm 15% kèm Hộp Nhung.',
  });

  private toastTimeoutId: ReturnType<typeof setTimeout> | null = null;

  setFeedback(
    type: 'info' | 'success' | 'warn' | 'remove',
    title: string,
    message: string,
    icon: string
  ): void {
    this.coffretFeedback.set({ type, title, message, icon });
    this.toastMessage.set(message);
    if (this.toastTimeoutId) {
      clearTimeout(this.toastTimeoutId);
    }
    this.toastTimeoutId = setTimeout(() => {
      this.toastMessage.set(null);
    }, 3500);
  }

  isInCoffret(productId: string): boolean {
    return this.coffretSlots().some((item) => item?.id === productId);
  }

  addToCoffret(item: BestsellerProduct): void {
    // Nếu chai đã có trong khay -> Bấm lại sẽ gỡ ra (Toggle)
    if (this.isInCoffret(item.id)) {
      const index = this.coffretSlots().findIndex((slot) => slot?.id === item.id);
      if (index !== -1) {
        this.removeFromCoffret(index);
      }
      return;
    }

    const slots = [...this.coffretSlots()];
    const emptyIndex = slots.findIndex((slot) => slot === null);
    if (emptyIndex !== -1) {
      slots[emptyIndex] = item;
      this.coffretSlots.set(slots);
      this.activePreset.set(null);
      const count = slots.filter(Boolean).length;
      if (count === 3) {
        this.setFeedback(
          'success',
          'Khay đã hoàn tất 3/3 chai!',
          `🎉 Đã chọn đủ 3 chai! Tiết kiệm ${this.coffretSavings().toLocaleString('vi-VN')}₫ (-15%) & Tặng kèm Hộp Nhung cao cấp.`,
          'verified'
        );
      } else {
        this.setFeedback(
          'info',
          'Đã đặt vào khay',
          `✓ Đã thêm ${item.name} vào khay (Đã chọn ${count}/3 chai - còn thiếu ${3 - count} chai).`,
          'add_circle'
        );
      }
    } else {
      this.setFeedback(
        'warn',
        'Khay đã đầy 3 chai',
        '⚠️ Khay đã đủ 3 chai. Hãy bấm vào chai có dấu ✓ bên dưới để gỡ bớt nếu muốn đổi mùi khác.',
        'warning'
      );
    }
  }

  removeFromCoffret(slotIndex: number): void {
    const slots = [...this.coffretSlots()];
    const removedItem = slots[slotIndex];
    slots[slotIndex] = null;
    this.coffretSlots.set(slots);
    this.activePreset.set(null);
    const remaining = slots.filter(Boolean).length;
    if (removedItem) {
      this.setFeedback(
        'remove',
        'Đã gỡ khỏi khay',
        `✕ Đã gỡ ${removedItem.name} khỏi khay. (Còn ${remaining}/3 chai)`,
        'remove_circle_outline'
      );
    }
  }

  clearCoffret(): void {
    this.coffretSlots.set([null, null, null]);
    this.activePreset.set(null);
    this.setFeedback(
      'info',
      'Đã làm trống khay',
      'Đã xóa sạch các chai trong khay. Quý khách có thể tự chọn lại hoặc bấm set gợi ý.',
      'restart_alt'
    );
  }

  /**
   * Áp dụng bộ gợi ý theo từng phong cách
   */
  applyStarterPreset(key: 'balanced' | 'night' | 'executive'): void {
    const preset = this.starterPresets.find((p) => p.key === key);
    if (!preset) return;

    const list = this.bestsellersList();
    const p1 = list.find((p) => p.id === preset.ids[0]);
    const p2 = list.find((p) => p.id === preset.ids[1]);
    const p3 = list.find((p) => p.id === preset.ids[2]);

    if (p1 && p2 && p3) {
      this.coffretSlots.set([p1, p2, p3]);
      this.activePreset.set(key);
      this.setFeedback(
        'success',
        `Đã kích hoạt ${preset.badge}`,
        `✨ Gợi ý ${preset.title}: ${p1.name} + ${p2.name} + ${p3.name} (-15% Combo & Hộp Nhung).`,
        'auto_awesome'
      );
    }
  }

  /**
   * Cung cấp phong cách và bối cảnh dùng dễ hiểu cho người mới
   */
  getProductVibe(productId: string): { badge: string; vibe: string; occasion: string } {
    switch (productId) {
      case 'creed-aventus-edp':
        return {
          badge: '👑 Lịch Lãm & Quyền Lực',
          vibe: 'Dứa nướng hun khói & gỗ bạch dương vương giả',
          occasion: 'Công sở, gặp đối tác, ký kết hợp đồng',
        };
      case 'mfk-baccarat-540-extrait':
        return {
          badge: '✨ Sang Trọng & Lộng Lẫy',
          vibe: 'Hạnh nhân đắng & long diên hương ambergris',
          occasion: 'Tiệc tối sang trọng, dạ hội, sự kiện thu đông',
        };
      case 'le-labo-santal-33':
        return {
          badge: '🌿 Tinh Tế & Trí Thức',
          vibe: 'Gỗ đàn hương Úc mộc mạc, giấy cói & da thuộc',
          occasion: 'Cà phê, dạo phố, phong cách tối giản thường nhật',
        };
      case 'kilian-angels-share':
        return {
          badge: '🍷 Quyến Rũ & Say Đắm',
          vibe: 'Rượu Cognac Pháp ủ sồi, vỏ quế & vani ngọt ấm',
          occasion: 'Hẹn hò lãng mạn, quán bar, đêm mưa lạnh',
        };
      case 'tom-ford-oud-wood':
        return {
          badge: '💼 Quyền Lực & Đĩnh Đạc',
          vibe: 'Gỗ trầm hương hoàng gia, cẩm lai & tiêu ấm',
          occasion: 'Họp cấp cao, ký kết hợp đồng, dạ tiệc sang trọng',
        };
      case 'xerjoff-naxos-1861':
        return {
          badge: '🍯 Ngọt Ngào & Vương Giả',
          vibe: 'Mật ong vàng Sicili, lá thuốc lá êm & cam chanh Ý',
          occasion: 'Du lịch nghỉ dưỡng, cocktail bar, phong cách phóng khoáng',
        };
      default:
        return {
          badge: '★ Kiệt Tác Tuyển Chọn',
          vibe: 'Nốt hương Niche độc bản cao cấp',
          occasion: 'Mọi thời điểm trong ngày',
        };
    }
  }

  addCoffretBoxToCart(): void {
    if (this.coffretFilledCount() < 3) {
      this.toastMessage.set('Quý khách vui lòng chọn đủ 3 chai để nhận ưu đãi Hộp Khám Phá.');
      setTimeout(() => this.toastMessage.set(null), 3000);
      return;
    }

    const items = this.coffretSlots().filter((p): p is BestsellerProduct => p !== null);
    const chosenSummary = items.map((p) => p.name).join(' · ');

    const syntheticBox: Product = {
      id: `COFFRET-3X10ML-${Date.now()}`,
      name: 'Hộp Khám Phá Hoàng Gia (3 Ống Chiết 10ml)',
      brand: 'Decant Privé Atelier',
      concentration: 'Extrait',
      gender: 'Unisex',
      origin: 'Atelier Paris',
      scentFamily: ['Woody', 'Oriental'],
      scentNotes: { top: [], middle: [], base: [] },
      description: `Hộp nhung nam châm dập logo mạ vàng chứa 3 ống chiết 10ml tuyển chọn: ${chosenSummary}`,
      thumbnail: items[0].image,
      images: [items[0].image],
      originalVolumeMl: 30,
      fullboxPrice: this.coffretOriginalTotal(),
      variants: [
        {
          id: `VAR-COFFRET-${Date.now()}`,
          volumeMl: 30,
          label: 'Hộp Khám Phá 3x10ml (Tiết Kiệm 15%)',
          isDecant: true,
          price: this.coffretFinalPrice(),
          costPrice: Math.round(this.coffretFinalPrice() * 0.6),
          barcode: 'COFFRET-3X10ML',
          multiplier: 1.0,
          accessoryCost: 0,
          isAvailable: true,
        },
      ],
      rating: 5.0,
      reviewCount: 1,
      isFeatured: true,
      isActive: true,
    };

    this.cartService.addItem(
      syntheticBox,
      syntheticBox.variants[0],
      1,
      `Hộp 3 chai 10ml: ${chosenSummary} (Kèm thiệp dập sáp niêm phong thủ công)`
    );

    this.toastMessage.set('Đã đưa Hộp Khám Phá 3x10ml vào giỏ hàng thành công!');
    setTimeout(() => {
      this.toastMessage.set(null);
    }, 4000);
  }

  // Danh sách sản phẩm bán chạy theo filter
  readonly filteredBestsellers = computed<BestsellerProduct[]>(() => {
    const list = this.bestsellersList();
    const filter = this.activeFilter();
    if (filter === 'all') return list;
    return list.filter((item) => item.scentFamily === filter);
  });

  setFilter(filter: 'all' | 'woody' | 'amber' | 'fresh'): void {
    this.activeFilter.set(filter);
  }

  toggleFavorite(productId: string, event: MouseEvent): void {
    event.stopPropagation();
    this.favorites.update((set) => {
      const next = new Set(set);
      if (next.has(productId)) {
        next.delete(productId);
      } else {
        next.add(productId);
      }
      return next;
    });
  }

  isFavorite(productId: string): boolean {
    return this.favorites().has(productId);
  }

  /**
   * Thêm sản phẩm bán chạy vào giỏ hàng với dung tích tương ứng (Chiết 10ml hoặc Fullbox)
   */
  onAddToCart(item: BestsellerProduct, type: 'decant' | 'fullbox', event: MouseEvent): void {
    event.stopPropagation();

    // Tìm sản phẩm tương ứng trong catalog của ApiService nếu có
    const allProducts = this.apiService.products();
    const foundProduct = allProducts.find(
      (p) => p.name.toLowerCase().includes(item.name.toLowerCase().slice(0, 10)) || p.id === item.id
    );

    if (foundProduct && foundProduct.variants.length > 0) {
      const targetVolume = type === 'decant' ? 10 : (foundProduct.variants.find(v => !v.isDecant)?.volumeMl || 100);
      const variant = foundProduct.variants.find((v) => v.volumeMl === targetVolume) || foundProduct.variants[0];
      this.cartService.addItem(foundProduct, variant, 1);
    }

    const label = type === 'decant' ? item.decantLabel : item.fullboxLabel;
    this.toastMessage.set(`Đã thêm ${item.name} (${label}) vào giỏ hàng`);

    setTimeout(() => {
      this.toastMessage.set(null);
    }, 3500);
  }

  navigateToProduct(item: BestsellerProduct): void {
    const allProducts = this.apiService.products();
    const found = allProducts.find(
      (p) => p.name.toLowerCase().includes(item.name.toLowerCase().slice(0, 10)) || p.id === item.id
    );
    if (found) {
      this.router.navigate(['/products', found.id]);
    } else {
      this.router.navigate(['/products']);
    }
  }

  onSubscribeVoucher(): void {
    if (this.emailInput().trim()) {
      this.isVoucherSubscribed.set(true);
    }
  }
}
