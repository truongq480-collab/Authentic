import {
  Component,
  ChangeDetectionStrategy,
  inject,
  signal,
  computed,
  OnInit,
  DestroyRef,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { NgOptimizedImage } from '@angular/common';
import { ApiService } from '../../../core/services/api.service';
import { CartService } from '../../../core/services/cart.service';
import { GiftBoxType } from '../../../core/models/order.model';
import { Product, PerfumeVariant } from '../../../core/models/product.model';
import { Category } from '../../../core/models/category.model';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { ScrollRevealDirective } from '../../../shared/directives/scroll-reveal.directive';
import {
  CURATED_GIFT_BOXES,
  GIFT_CRAFT_PILLARS,
  GIFT_OCCASION_OPTIONS,
  CuratedGiftBoxConfig,
  GiftCraftPillar,
  GiftOccasionOption,
} from '../models/gift-set.model';

export interface ResolvedCuratedBox {
  config: CuratedGiftBoxConfig;
  items: Array<{ product: Product; variant: PerfumeVariant }>;
  totalPrice: number;
}

@Component({
  selector: 'app-gifts-page',
  imports: [RouterLink, FormsModule, NgOptimizedImage, CurrencyVndPipe, ScrollRevealDirective],
  templateUrl: './gifts-page.component.html',
  styleUrl: './gifts-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GiftsPageComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly cartService = inject(CartService);
  private readonly destroyRef = inject(DestroyRef);

  readonly allProducts = this.apiService.products;
  readonly dbCategories = signal<Category[]>([]);

  readonly craftPillars: GiftCraftPillar[] = GIFT_CRAFT_PILLARS;
  readonly occasionOptions: GiftOccasionOption[] = GIFT_OCCASION_OPTIONS;

  /** Các bộ quà tặng riêng do Admin tạo (nếu có gán categoryId = CAT-COFFRET) */
  readonly adminGiftProducts = computed<Product[]>(() =>
    this.allProducts().filter((p) => p.isActive && p.categoryId === 'CAT-COFFRET')
  );

  /** Danh sách nước hoa dùng để tự thiết kế hộp quà 3 ống chiết */
  readonly builderCatalog = computed<Product[]>(() =>
    this.allProducts().filter(
      (p) => p.isActive && p.categoryId !== 'CAT-COFFRET' && p.categoryId !== 'CAT-ACCESSORY'
    )
  );

  /** Danh mục lọc nhanh lấy động từ bảng ERD 2.2 categories */
  readonly filterCategories = computed<Category[]>(() => {
    const cats = this.dbCategories();
    if (cats.length > 0) {
      const order: Record<string, number> = { 'CAT-MEN': 1, 'CAT-WOMEN': 2, 'CAT-UNISEX': 3 };
      return [...cats].sort((a, b) => (order[a.id] ?? 99) - (order[b.id] ?? 99));
    }
    return [
      { id: 'CAT-MEN', name: 'Nước Hoa Nam', slug: 'nuoc-hoa-nam', isActive: true },
      { id: 'CAT-WOMEN', name: 'Nước Hoa Nữ', slug: 'nuoc-hoa-nu', isActive: true },
      { id: 'CAT-UNISEX', name: 'Nước Hoa Unisex', slug: 'nuoc-hoa-unisex', isActive: true },
    ];
  });

  readonly selectedCategoryFilter = signal<string>('all');

  readonly filteredBuilderProducts = computed<Product[]>(() => {
    const activeCat = this.selectedCategoryFilter();
    const list = this.builderCatalog();
    if (activeCat === 'all') return list;
    return list.filter((p) => {
      if (p.categoryId === activeCat) return true;
      const g = (p.gender || '').toLowerCase();
      if (activeCat === 'CAT-MEN') return g === 'men' || g === 'nam' || g === 'male';
      if (activeCat === 'CAT-WOMEN') return g === 'women' || g === 'nữ' || g === 'nu' || g === 'female';
      if (activeCat === 'CAT-UNISEX') return g === 'unisex';
      return false;
    });
  });

  /** 3 Bộ quà tặng gợi ý ghép từ kho sản phẩm thật trong MongoDB */
  readonly curatedBoxes = computed<ResolvedCuratedBox[]>(() => {
    const catalog = this.builderCatalog();
    if (catalog.length === 0) return [];

    return CURATED_GIFT_BOXES.map((config, boxIndex) => {
      const chosen: Product[] = [];
      for (const pid of config.preferredProductIds) {
        const found = catalog.find((p) => p.id === pid);
        if (found) chosen.push(found);
      }
      // Bổ sung fallback nếu kho có ít sản phẩm trùng ID
      let fallbackIdx = boxIndex;
      while (chosen.length < 3 && chosen.length < catalog.length) {
        const candidate = catalog[fallbackIdx % catalog.length];
        if (!chosen.some((c) => c.id === candidate.id)) {
          chosen.push(candidate);
        }
        fallbackIdx += 1;
        if (fallbackIdx > catalog.length * 2) break;
      }

      const items = chosen.map((product) => ({
        product,
        variant: this.getPreferredGiftVariant(product),
      }));
      const totalPrice = items.reduce((sum, entry) => sum + entry.variant.price, 0);
      return { config, items, totalPrice };
    });
  });

  // --- TRẠNG THÁI TỰ THIẾT KẾ HỘP QUÀ 3 ỐNG CHIẾT ---
  readonly selectedSlotIds = signal<string[]>([]);
  readonly selectedBoxType = signal<GiftBoxType>('bespoke_lacquer');
  readonly includeWaxSeal = signal<boolean>(true);
  readonly includeHandwrittenCard = signal<boolean>(true);
  readonly cardOccasion = signal<string>('BIRTHDAY');
  readonly recipientName = signal<string>('');
  readonly giftMessage = signal<string>('');
  readonly toastMessage = signal<string | null>(null);

  readonly selectedSlots = computed<Array<{ product: Product; variant: PerfumeVariant } | null>>(() => {
    const ids = this.selectedSlotIds();
    const catalog = this.builderCatalog();
    const slots: Array<{ product: Product; variant: PerfumeVariant } | null> = [null, null, null];
    for (let i = 0; i < 3; i++) {
      const pid = ids[i];
      if (!pid) continue;
      const product = catalog.find((p) => p.id === pid);
      if (product) {
        slots[i] = { product, variant: this.getPreferredGiftVariant(product) };
      }
    }
    return slots;
  });

  readonly filledCount = computed<number>(() => this.selectedSlots().filter(Boolean).length);
  readonly isBoxComplete = computed<boolean>(() => this.filledCount() === 3);

  readonly builderItemsTotal = computed<number>(() =>
    this.selectedSlots().reduce((sum, slot) => sum + (slot ? slot.variant.price : 0), 0)
  );

  readonly estimatedBoxFee = computed<number>(() => {
    if (this.selectedBoxType() === 'standard_velvet') return 0;
    return this.builderItemsTotal() >= 1500000 ? 0 : 150000;
  });

  readonly builderGrandTotal = computed<number>(
    () => this.builderItemsTotal() + this.estimatedBoxFee()
  );

  ngOnInit(): void {
    this.apiService
      .getCategories(false)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((cats) => this.dbCategories.set(cats || []));
  }

  /** Chọn biến thể chiết 10ml (ưu tiên hàng đầu cho hộp quà 3 ống) */
  getPreferredGiftVariant(product: Product): PerfumeVariant {
    return (
      product.variants.find((v) => v.volumeMl === 10) ||
      product.variants.find((v) => v.isDecant) ||
      product.variants[0]
    );
  }

  getNotesPreview(product: Product): string {
    const notes = [
      ...(product.scentNotes?.top || []).slice(0, 2),
      ...(product.scentNotes?.middle || []).slice(0, 1),
    ];
    return notes.join(' · ') || 'Hương thơm tuyển chọn';
  }

  getSlotPosition(productId: string): number {
    return this.selectedSlotIds().indexOf(productId);
  }

  toggleProductInBox(product: Product): void {
    const current = this.selectedSlotIds();
    const existingIdx = current.indexOf(product.id);
    if (existingIdx >= 0) {
      this.selectedSlotIds.set(current.filter((_, idx) => idx !== existingIdx));
      return;
    }
    if (current.length >= 3) {
      this.showToast('Hộp quà đã đủ 3 ống chiết. Hãy bỏ chọn 1 mùi để thay đổi.');
      return;
    }
    this.selectedSlotIds.set([...current, product.id]);
  }

  removeSlotAt(index: number): void {
    this.selectedSlotIds.update((list) => list.filter((_, idx) => idx !== index));
  }

  clearBuilder(): void {
    this.selectedSlotIds.set([]);
  }

  /** Nạp nhanh 3 mùi của một bộ gợi ý vào khung tự tùy biến */
  loadCuratedIntoBuilder(box: ResolvedCuratedBox): void {
    this.selectedSlotIds.set(box.items.map((item) => item.product.id));
    this.selectedBoxType.set(box.config.defaultBox);
    this.cardOccasion.set(box.config.defaultOccasion);
    this.scrollToSection('gift-builder');
    this.showToast(`Đã nạp "${box.config.title}" vào khung tùy biến — bạn có thể đổi mùi hoặc ghi thiệp.`);
  }

  /** Thêm trọn bộ quà gợi ý trực tiếp vào giỏ hàng & mở Mini-Cart Drawer */
  addCuratedBoxToCart(box: ResolvedCuratedBox): void {
    if (box.items.length === 0) return;
    for (const entry of box.items) {
      this.cartService.addItem(entry.product, entry.variant, 1);
    }
    this.cartService.setGiftBox(box.config.defaultBox);
    this.cartService.setWaxSeal(true);
    this.cartService.setHandwrittenCard(true);
    this.cartService.setCardOccasion(box.config.defaultOccasion);
    this.cartService.openDrawer();
    this.showToast(`Đã thêm "${box.config.title}" (3 ống 10ml) kèm hộp quà vào giỏ hàng.`);
  }

  /** Thêm bộ quà do Admin cấu hình (CAT-COFFRET) vào giỏ */
  addAdminGiftProductToCart(product: Product): void {
    const variant = product.variants[0];
    if (!variant) return;
    this.cartService.addItem(product, variant, 1);
    this.cartService.setGiftBox('bespoke_lacquer');
    this.cartService.openDrawer();
  }

  /** Hoàn tất bộ quà tự thiết kế 3 ống chiết -> đẩy vào giỏ hàng & đồng bộ thiệp viết tay */
  addCustomBoxToCart(): void {
    const filled = this.selectedSlots().filter(
      (s): s is { product: Product; variant: PerfumeVariant } => s !== null
    );
    if (filled.length < 3) {
      this.showToast(`Vui lòng chọn đủ 3 mùi hương (hiện mới chọn ${filled.length}/3).`);
      return;
    }

    for (const entry of filled) {
      this.cartService.addItem(entry.product, entry.variant, 1);
    }
    this.cartService.setGiftBox(this.selectedBoxType());
    this.cartService.setWaxSeal(this.includeWaxSeal());
    this.cartService.setHandwrittenCard(this.includeHandwrittenCard());
    this.cartService.setCardOccasion(this.cardOccasion());
    if (this.recipientName().trim()) {
      this.cartService.setCardRecipient(this.recipientName().trim());
    }
    if (this.giftMessage().trim()) {
      this.cartService.setGiftNote(this.giftMessage().trim());
    }

    this.cartService.openDrawer();
    this.showToast('Đã thêm Hộp Quà 3 Ống Chiết cùng lời chúc của bạn vào giỏ hàng.');
  }

  scrollToSection(sectionId: string): void {
    if (typeof document === 'undefined') return;
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  private showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => {
      if (this.toastMessage() === msg) {
        this.toastMessage.set(null);
      }
    }, 3600);
  }
}
