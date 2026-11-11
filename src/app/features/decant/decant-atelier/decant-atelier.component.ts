/**
 * @file decant-atelier.component.ts
 * @description Trình điều phối phân hệ Decant Privé Atelier (Chai chiết & San chiết vô trùng y khoa)
 * Quản lý các luồng tương tác: Khám phá Discovery Coffret, Trạm Refill 10ml/20ml,
 * Phễu thẩm hương tránh mua mù (Skin Chemistry Tester), Thước tính toán hoàn tiền 100% Fullbox,
 * và Bộ công cụ cá nhân hóa Bespoke Box 3-5 ống.
 */

import {
  Component,
  ChangeDetectionStrategy,
  inject,
  signal,
  computed,
  OnInit,
  DestroyRef,
} from '@angular/core';
import { CommonModule, NgOptimizedImage } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiService } from '../../../core/services/api.service';
import { CartService } from '../../../core/services/cart.service';
import { AuthService } from '../../../core/services/auth.service';
import { WishlistService } from '../../../core/services/wishlist.service';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import {
  COFFRET_SETS,
  REFILL_PRODUCTS,
  SKIN_TESTER_OPTIONS,
  FRAGRANCE_FAMILY_SAMPLES,
} from '../constants/decant.constant';
import {
  DiscoveryCoffretSet,
  RefillProduct,
  FragranceFamilySample,
  DecantReview,
} from '../models/decant.model';
import { Product, PerfumeVariant } from '../../../core/models/product.model';
import { CustomerReview } from '../../../core/models/review.model';

@Component({
  selector: 'app-decant-atelier',
  imports: [CommonModule, FormsModule, RouterLink, CurrencyVndPipe, NgOptimizedImage],
  templateUrl: './decant-atelier.component.html',
  styleUrl: './decant-atelier.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DecantAtelierComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly cartService = inject(CartService);
  private readonly apiService = inject(ApiService);
  readonly authService = inject(AuthService);
  readonly wishlistService = inject(WishlistService);

  readonly currentUser = computed(() => this.authService.currentUser());
  readonly isLoggedIn = computed(() => this.authService.isLoggedIn());

  // --- DỮ LIỆU CỐT LÕI (NẠP ĐỘNG TỪ APISERVICE / MONGODB) ---
  readonly allPerfumes = computed<Product[]>(() => this.apiService.products());

  readonly coffretSets = computed<DiscoveryCoffretSet[]>(() => {
    const list = this.allPerfumes();
    if (list.length < 3) return [];

    return [
      {
        id: 'SET-CURATED-DISCOVERY',
        name: 'Set Khám Phá Tuyển Chọn',
        subtitle: 'Bộ 3 Ống Chiết 5ml Nghệ Nhân',
        tag: '3x 5ml Coffret',
        occasion: 'Đa Dụng & Thường Nhật',
        tubesCount: 3,
        tubeVolumeMl: 5,
        price: 890000,
        image:
          list[0]?.thumbnail ||
          list[0]?.images?.[0] ||
          'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?q=80&w=800&auto=format&fit=crop',
        items: list.slice(0, 3).map((p) => ({
          brand: p.brand,
          name: p.name,
          productId: p.id,
        })),
        description: 'Tuyển tập 3 nốt hương cao cấp mang đậm dấu ấn nghệ thuật chế tác thủ công.',
      },
    ];
  });

  readonly refillProducts = computed<RefillProduct[]>(() => {
    const perfumes = this.allPerfumes();
    if (!perfumes || perfumes.length === 0) return [];

    return perfumes.slice(0, 4).map((p) => {
      const decantVar = p.variants?.find((v) => v.isDecant && v.volumeMl === 10) || p.variants?.[0];
      const basePrice = decantVar?.price || 600000;
      const top = (p.scentNotes?.top || []).slice(0, 2).join(', ');
      const base = (p.scentNotes?.base || []).slice(0, 2).join(', ');

      return {
        id: `REFILL-${p.id}`,
        productId: p.id,
        brand: p.brand,
        name: p.name,
        notesSummary: [top, base].filter(Boolean).join(' · ') || 'Nốt hương Niche độc bản',
        badgeTag: 'Nghệ Thuật San Chiết',
        batchTag: 'Chiết Khí Argon',
        image: p.thumbnail || p.images?.[0] || '',
        variants: {
          '10ml': {
            price: basePrice,
            volumeMl: 10,
            label: `10ml · ${basePrice.toLocaleString('vi-VN')}₫`,
          },
          '20ml': {
            price: Math.round(basePrice * 1.85),
            volumeMl: 20,
            label: `20ml · ${Math.round(basePrice * 1.85).toLocaleString('vi-VN')}₫`,
          },
        },
      };
    });
  });

  readonly skinTesterOptions = signal(SKIN_TESTER_OPTIONS);

  readonly fragranceSamples = computed<FragranceFamilySample[]>(() => {
    const perfumes = this.allPerfumes();
    if (!perfumes || perfumes.length === 0) return [];

    const familyViMap: Record<string, string> = {
      citrus: 'Cam Chanh & Khoáng Biển',
      floral: 'Hoa Cỏ Quý Tộc',
      woody: 'Gỗ Hun Khói & Trầm Hương',
      amber: 'Hổ Phách & Vani Say Đắm',
    };

    return perfumes.map((p) => {
      const primaryFam = (p.scentFamily?.[0] || 'Citrus').toLowerCase();
      const famKey: 'citrus' | 'floral' | 'woody' | 'amber' =
        primaryFam === 'citrus' || primaryFam === 'floral' || primaryFam === 'woody' || primaryFam === 'amber'
          ? primaryFam
          : 'woody';

      const decantVar = p.variants?.find((v) => v.isDecant && v.volumeMl === 10) || p.variants?.[0];
      const basePrice = decantVar?.price || 500000;
      const vialPrice = Math.round(basePrice * 0.25);
      const tube5mlPrice = Math.round(basePrice * 0.55);
      const notes = [
        ...(p.scentNotes?.top || []),
        ...(p.scentNotes?.middle || []),
      ].slice(0, 3).join(', ') || 'Nốt hương Niche độc bản';

      return {
        id: `SMP-${p.id}`,
        productId: p.id,
        family: famKey,
        familyNameVi: familyViMap[famKey] || 'Nhóm Hương Quý Tộc',
        name: p.name,
        brand: p.brand,
        vialPrice,
        tube5mlPrice,
        image: p.thumbnail || p.images?.[0] || '',
        keyNotes: notes,
      };
    });
  });

  readonly reviews = signal<DecantReview[]>([]);

  ngOnInit(): void {
    this.apiService
      .getAllReviews()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((data) => {
        if (data && data.length > 0) {
          this.reviews.set(data.map((r) => this.mapCustomerReviewToDecantReview(r)));
        } else {
          this.reviews.set([]);
        }
      });
  }

  private mapCustomerReviewToDecantReview(cr: CustomerReview): DecantReview {
    const authorName = cr.userName || cr.author || 'Khách hàng VIP';
    return {
      id: cr.id,
      authorName,
      authorTitle: cr.role || 'Thượng khách xác thực',
      avatar:
        cr.userAvatar ||
        (cr.images && cr.images[0]) ||
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=300&auto=format&fit=crop',
      rating: cr.rating || 5,
      purchasedProduct:
        cr.variantPurchased ||
        (cr.purchasedVolumeMl ? `Đã mua Chiết ${cr.purchasedVolumeMl}ml` : 'Đã mua sản phẩm chính hãng'),
      content:
        cr.comment ||
        cr.content ||
        'Dịch vụ san chiết vô trùng y khoa và đóng gói rất tinh xảo, mùi hương nguyên bản chuẩn xác tuyệt đối.',
    };
  }

  /**
   * Danh sách sản phẩm Refill thích ứng theo ngữ cảnh người dùng:
   * - Nếu đã đăng nhập: Ưu tiên đồng bộ các mùi hương từ Danh sách Yêu thích cá nhân của chính thượng khách đó.
   * - Nếu là khách vãng lai: Hiển thị 4 nốt hương chữ ký kinh điển quốc tế (Best-sellers).
   */
  readonly dynamicRefillProducts = computed<RefillProduct[]>(() => {
    const user = this.currentUser();
    const wishlist = this.wishlistService.items();

    // 1. Nếu đã đăng nhập và có sản phẩm yêu thích / mùi chữ ký
    if (user && wishlist.length > 0) {
      const userRefills: RefillProduct[] = wishlist.slice(0, 4).map((item, idx) => {
        const basePrice = item.decantPrice || 750000;
        return {
          id: `REFILL-USER-${item.id || idx}`,
          productId: item.perfumeId || item.id,
          brand: item.brand,
          name: `${item.name}`,
          notesSummary: item.notes || 'Nốt hương chữ ký trong danh sách lưu trữ của quý khách',
          badgeTag: 'Mùi Hương Yêu Thích',
          batchTag: 'Chiết Khí Argon',
          image: item.image,
          variants: {
            '10ml': {
              price: basePrice,
              volumeMl: 10,
              label: `10ml · ${basePrice.toLocaleString('vi-VN')}₫`,
            },
            '20ml': {
              price: Math.round(basePrice * 1.85),
              volumeMl: 20,
              label: `20ml · ${Math.round(basePrice * 1.85).toLocaleString('vi-VN')}₫`,
            },
          },
        };
      });

      // Nếu ít hơn 4 chai, bổ sung các chai kinh điển từ catalog
      if (userRefills.length < 4) {
        const remainingCount = 4 - userRefills.length;
        const fallbackFill = this.refillProducts().filter(
          (m) => !userRefills.some((u) => u.productId === m.productId)
        ).slice(0, remainingCount);
        return [...userRefills, ...fallbackFill];
      }

      return userRefills;
    }

    // 2. Mặc định cho Khách Vãng Lai hoặc tài khoản mới chưa lưu mùi
    return this.refillProducts();
  });

  // --- TRẠNG THÁI TƯƠNG TÁC: REFILL DUNG TÍCH (10ml vs 20ml) ---
  readonly selectedRefillSizes = signal<Record<string, '10ml' | '20ml'>>({});

  // --- TRẠNG THÁI TƯƠNG TÁC: TAB NHÓM HƯƠNG (SKIN CHEMISTRY) ---
  readonly activeFamily = signal<'citrus' | 'floral' | 'woody' | 'amber'>('citrus');

  readonly filteredSamples = computed(() => {
    const family = this.activeFamily();
    return this.fragranceSamples().filter((s) => s.family === family);
  });

  // --- TRẠNG THÁI TƯƠNG TÁC: MODAL TÙY BIẾN BESPOKE BOX ---
  readonly isBespokeModalOpen = signal<boolean>(false);
  readonly bespokeSize = signal<3 | 5>(3);
  readonly selectedBespokeIds = signal<string[]>([]);

  readonly bespokePrice = computed<number>(() => {
    return this.bespokeSize() === 3 ? 850000 : 1350000;
  });

  readonly isBespokeComplete = computed<boolean>(() => {
    return this.selectedBespokeIds().length === this.bespokeSize();
  });

  // --- TRẠNG THÁI: FORM ĐĂNG KÝ QUÀ TẶNG 2ML ---
  promoEmail = '';
  readonly isPromoSubmitted = signal<boolean>(false);

  // --- TOAST THÔNG BÁO ---
  readonly toastMessage = signal<string | null>(null);

  /**
   * Cuộn mượt đến phân đoạn nội dung trên trang Decant mà không làm đổi route
   */
  scrollToSection(sectionId: string): void {
    if (typeof document === 'undefined') return;
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  /**
   * Chuyển đổi dung tích Refill 10ml <-> 20ml
   */
  setRefillSize(refillId: string, size: '10ml' | '20ml'): void {
    this.selectedRefillSizes.update((state) => ({
      ...state,
      [refillId]: size,
    }));
  }

  /**
   * Lấy giá hiện tại của sản phẩm Refill theo dung tích đang chọn
   */
  getRefillPrice(product: RefillProduct): number {
    const size = this.selectedRefillSizes()[product.id] || '10ml';
    return product.variants[size].price;
  }

  /**
   * Thêm Discovery Coffret Set vào giỏ hàng
   */
  addCoffretToCart(set: DiscoveryCoffretSet): void {
    const syntheticProduct: Product = {
      id: `PROD-${set.id}`,
      name: set.name,
      brand: 'Decant Privé Atelier',
      concentration: 'EDP',
      gender: 'Unisex',
      origin: 'Pháp',
      scentFamily: ['Citrus', 'Woody'],
      scentNotes: { top: [], middle: [], base: [] },
      description: set.subtitle,
      thumbnail: set.image,
      images: [set.image],
      originalVolumeMl: set.tubesCount * set.tubeVolumeMl,
      fullboxPrice: set.price,
      variants: [
        {
          id: `VAR-${set.id}`,
          volumeMl: set.tubesCount * set.tubeVolumeMl,
          label: `${set.tag} (${set.tubesCount} ống x ${set.tubeVolumeMl}ml)`,
          isDecant: true,
          price: set.price,
          costPrice: set.price * 0.6,
          barcode: set.id,
          multiplier: 1,
          accessoryCost: 50000,
          isAvailable: true,
        },
      ],
      rating: 5,
      reviewCount: 45,
      isFeatured: true,
      isActive: true,
    };

    const note = `Bao gồm 3 ống 5ml: ${set.items.map((i) => i.name).join(', ')}`;
    this.cartService.addItem(syntheticProduct, syntheticProduct.variants[0], 1, note);
    this.showToast(`Đã thêm ${set.name} vào giỏ hàng!`);
  }

  /**
   * Thêm Signature Refill vào giỏ hàng
   */
  addRefillToCart(refill: RefillProduct): void {
    const size = this.selectedRefillSizes()[refill.id] || '10ml';
    const volumeMl = size === '10ml' ? 10 : 20;
    const price = refill.variants[size].price;

    const originalProduct = this.allPerfumes().find((p) => p.id === refill.productId);
    const matchedVariant = originalProduct?.variants.find((v) => v.volumeMl === volumeMl);

    if (originalProduct && matchedVariant) {
      this.cartService.addItem(
        originalProduct,
        matchedVariant,
        1,
        `Quy cách Refill ${size} vòi mạ vàng 18K khí Argon`
      );
    } else {
      const syntheticProduct: Product = {
        id: `PROD-${refill.id}-${size}`,
        name: `${refill.name} (${size})`,
        brand: refill.brand,
        concentration: 'EDP',
        gender: 'Unisex',
        origin: 'Pháp',
        scentFamily: ['Oriental'],
        scentNotes: { top: [], middle: [], base: [] },
        description: refill.notesSummary,
        thumbnail: refill.image,
        images: [refill.image],
        originalVolumeMl: volumeMl,
        fullboxPrice: price,
        variants: [
          {
            id: `VAR-${refill.id}-${size}`,
            volumeMl,
            label: `Refill ${size} Vòi Khí Trơ`,
            isDecant: true,
            price,
            costPrice: price * 0.6,
            barcode: `${refill.id}-${size}`,
            multiplier: 1,
            accessoryCost: 35000,
            isAvailable: true,
          },
        ],
        rating: 5,
        reviewCount: 30,
        isFeatured: true,
        isActive: true,
      };
      this.cartService.addItem(syntheticProduct, syntheticProduct.variants[0], 1);
    }

    this.showToast(`Đã tiếp tế ${refill.name} (${size}) vào giỏ hàng!`);
  }

  /**
   * Thêm mẫu thử Vial (2ml hoặc 5ml) vào giỏ hàng
   */
  addSampleToCart(sample: FragranceFamilySample, size: '2ml' | '5ml'): void {
    const originalProduct = this.allPerfumes().find((p) => p.id === sample.productId);
    const volumeMl = size === '2ml' ? 2 : 5;
    const price = size === '2ml' ? sample.vialPrice : sample.tube5mlPrice;

    if (originalProduct) {
      const matchedVariant = originalProduct.variants.find((v) => v.volumeMl === volumeMl);
      if (matchedVariant) {
        this.cartService.addItem(
          originalProduct,
          matchedVariant,
          1,
          `Mẫu thử chuẩn phòng Lab (${size})`
        );
        this.showToast(`Đã thêm mẫu thử ${sample.name} (${size}) vào giỏ hàng!`);
        return;
      }
    }

    const syntheticVariant: PerfumeVariant = {
      id: `VAR-${sample.id}-${size}`,
      volumeMl,
      label: size === '2ml' ? 'Vial Thử 2ml' : 'Ống Bỏ Túi 5ml',
      isDecant: true,
      price,
      costPrice: price * 0.6,
      barcode: `${sample.id}-${size}`,
      multiplier: 1,
      accessoryCost: 20000,
      isAvailable: true,
    };

    const syntheticProduct: Product = {
      id: `PROD-${sample.id}-${size}`,
      name: `${sample.name} (${size})`,
      brand: sample.brand,
      concentration: 'EDP',
      gender: 'Unisex',
      origin: 'Châu Âu',
      scentFamily: [sample.family === 'woody' ? 'Woody' : sample.family === 'citrus' ? 'Citrus' : 'Floral'],
      scentNotes: { top: [], middle: [], base: [] },
      description: sample.keyNotes,
      thumbnail: sample.image,
      images: [sample.image],
      originalVolumeMl: volumeMl,
      fullboxPrice: price,
      variants: [syntheticVariant],
      rating: 5,
      reviewCount: 20,
      isFeatured: false,
      isActive: true,
    };

    this.cartService.addItem(syntheticProduct, syntheticVariant, 1);
    this.showToast(`Đã thêm mẫu thử ${sample.name} (${size}) vào giỏ hàng!`);
  }

  /**
   * Mở modal cá nhân hóa Bespoke Box
   */
  openBespokeModal(initialSize: 3 | 5 = 3): void {
    this.bespokeSize.set(initialSize);
    this.selectedBespokeIds.set([]);
    this.isBespokeModalOpen.set(true);
    document.body.style.overflow = 'hidden';
  }

  /**
   * Đóng modal Bespoke
   */
  closeBespokeModal(): void {
    this.isBespokeModalOpen.set(false);
    document.body.style.overflow = '';
  }

  /**
   * Đổi kích cỡ hộp Bespoke (3 ống hoặc 5 ống)
   */
  setBespokeSize(size: 3 | 5): void {
    this.bespokeSize.set(size);
    if (this.selectedBespokeIds().length > size) {
      this.selectedBespokeIds.update((ids) => ids.slice(0, size));
    }
  }

  /**
   * Toggle chọn / bỏ chọn mùi hương cho hộp Bespoke
   */
  toggleBespokePerfume(perfumeId: string): void {
    const current = this.selectedBespokeIds();
    const index = current.indexOf(perfumeId);

    if (index >= 0) {
      this.selectedBespokeIds.set(current.filter((id) => id !== perfumeId));
    } else {
      if (current.length < this.bespokeSize()) {
        this.selectedBespokeIds.set([...current, perfumeId]);
      } else {
        this.showToast(`Hộp này chỉ chứa tối đa ${this.bespokeSize()} ống chiết!`);
      }
    }
  }

  /**
   * Thêm Hộp Bespoke tự mix vào giỏ hàng
   */
  addBespokeBoxToCart(): void {
    if (!this.isBespokeComplete()) return;

    const chosenPerfumes = this.allPerfumes().filter((p) =>
      this.selectedBespokeIds().includes(p.id)
    );
    const chosenNames = chosenPerfumes.map((p) => `${p.brand} - ${p.name}`).join(' | ');
    const count = this.bespokeSize();
    const price = this.bespokePrice();

    const syntheticProduct: Product = {
      id: `PROD-BESPOKE-${Date.now()}`,
      name: `Bộ Tuyển Tập Bespoke Atelier (${count} Ống Chiết 5ml)`,
      brand: 'Decant Privé Atelier',
      concentration: 'Extrait',
      gender: 'Unisex',
      origin: 'Atelier Paris',
      scentFamily: ['Woody', 'Oriental'],
      scentNotes: { top: [], middle: [], base: [] },
      description: `Hộp nhung nam châm dập logo vàng chứa ${count} ống chiết 5ml tự chọn: ${chosenNames}`,
      thumbnail:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuAK3PHaVZSgiBvOtlapoxL_N_0rBcnwUuegIR0ezqRlL43eZJxeJ85rjaGqfy_VAPKOCo6DhSjY6sbp0d9T13AuYCH_iv3zJQwo-iEqJYNmNuZzgOddn_i1X5fiijrsHIC7QOVhLF7ANObzC5klTpihVoQD1kI44B54ffgdo0FztHCIh9dpno5YyeZLn-6EphZGR5I2x0xnTSxe7s0p4SUNoq6puWjGmnkagkA5rBi7VPSvugSe1py4jg',
      images: [],
      originalVolumeMl: count * 5,
      fullboxPrice: price,
      variants: [
        {
          id: `VAR-BESPOKE-${Date.now()}`,
          volumeMl: count * 5,
          label: `Set ${count}x 5ml Bespoke`,
          isDecant: true,
          price,
          costPrice: price * 0.6,
          barcode: `BESPOKE-${count}`,
          multiplier: 1,
          accessoryCost: 80000,
          isAvailable: true,
        },
      ],
      rating: 5,
      reviewCount: 1,
      isFeatured: false,
      isActive: true,
    };

    this.cartService.addItem(
      syntheticProduct,
      syntheticProduct.variants[0],
      1,
      `Tự chọn ${count} mùi: ${chosenNames}`
    );

    this.closeBespokeModal();
    this.showToast(`Đã thêm Hộp Bespoke ${count} Mùi vào giỏ hàng!`);
  }

  /**
   * Xử lý đăng ký nhận quà tặng 2ml
   */
  onPromoSubmit(): void {
    if (!this.promoEmail || !this.promoEmail.includes('@')) {
      this.showToast('Vui lòng nhập địa chỉ email hợp lệ!');
      return;
    }
    this.isPromoSubmitted.set(true);
    this.showToast(
      'Chúc mừng quý khách! Quà tặng ống mẫu 2ml và voucher giảm 100% đã được ghi nhận vào email.'
    );
  }

  /**
   * Hiển thị Toast thông báo ngắn
   */
  private showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => {
      this.toastMessage.set(null);
    }, 3800);
  }
}
