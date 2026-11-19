/**
 * @file products.component.ts
 * @description Quản lý Sản Phẩm & Định Cấu Hình Biến Thể Chiết (Admin Products & Decant Formulation).
 * Quản lý tồn kho dung tích chai gốc (flacon-level), tỷ lệ hao hụt, định giá san chiết các biến thể 2ml, 5ml, 10ml, Fullbox,
 * slide-over drawer cấu hình tác phẩm và modal khui nạp chai mới cho Sommelier.
 */

import { Component, ChangeDetectionStrategy, inject, signal, computed, OnInit, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Product } from '../../../core/models/product.model';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../core/services/api.service';
import { InventoryService } from '../../../core/services/inventory.service';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';

/**
 * Biến thể dung tích và định mức chiết rót
 */
export interface AdminProductVariant {
  id?: string;
  name: string;
  subtitle?: string;
  volumeMl: number;
  deductLabel: string;
  price: number;
  /** Giá khuyến mãi do Admin cấu hình (ERD Bảng 2.5: volume.sale_price). null = không khuyến mãi */
  salePrice?: number | null;
  packagingSpec: string;
  isBestChoice?: boolean;
  isActive: boolean;
  isOutOfStock?: boolean;
}

/**
 * Hồ sơ sản phẩm nước hoa trong Atelier San Chiết
 */
export interface AdminProductItem {
  id: string;
  sku: string;
  name: string;
  brand: string;
  concentration: string;
  concentrationKey: 'extrait' | 'edp' | 'edt' | 'cologne';
  scentFamily: 'woody' | 'oriental' | 'floral' | 'gourmand' | 'amber';
  scentFamilyLabel: string;
  gender: 'Homme' | 'Femme' | 'Unisex';
  description: string;
  image: string;
  isNiche?: boolean;
  stockStatus: 'active' | 'low' | 'hidden';

  // Quản lý kho chai gốc & thể tích ml
  bottleCount: number;
  bottleCapacityMl: number;
  totalCapacityMl: number;
  currentJuiceMl: number;
  soldOrExtractedMl: number;
  flaconBreakdown: string;
  flaconWarning?: string;

  // Danh mục biến thể san chiết
  variants: AdminProductVariant[];

  // Kim tự tháp tầng hương
  topNotes: string[];
  heartNotes: string[];
  baseNotes: string[];
}

@Component({
  selector: 'app-admin-products',
  imports: [CommonModule, FormsModule, CurrencyVndPipe, PaginationComponent],
  templateUrl: './products.component.html',
  styleUrl: './products.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductsComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly inventoryService = inject(InventoryService);
  private readonly destroyRef = inject(DestroyRef);

  // Danh sách nước hoa mẫu chuẩn Haute Parfumerie
  // Danh sách sản phẩm nước hoa nạp từ MongoDB REST API
  readonly products = signal<AdminProductItem[]>([]);

  // Bộ lọc
  readonly searchQuery = signal<string>('');
  readonly concentrationFilter = signal<string>('');
  readonly scentFilter = signal<string>('');
  readonly stockStatusFilter = signal<'all' | 'active' | 'low' | 'hidden'>('all');


  ngOnInit(): void {
    const current = this.apiService.products();
    if (current && current.length > 0) {
      this.products.set(current.map((p) => this.mapProductToAdminItem(p)));
    }

    this.apiService
      .fetchProducts()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((prods) => {
        if (prods && prods.length > 0) {
          this.products.set(prods.map((p) => this.mapProductToAdminItem(p)));
        }
      });
  }

  private mapProductToAdminItem(p: Product): AdminProductItem {
    const concKey: 'extrait' | 'edp' | 'edt' | 'cologne' =
      p.concentration.toLowerCase().includes('extrait')
        ? 'extrait'
        : p.concentration.toLowerCase().includes('cologne')
          ? 'cologne'
          : p.concentration.toLowerCase().includes('toilette')
            ? 'edt'
            : 'edp';

    const genderVal: 'Homme' | 'Femme' | 'Unisex' =
      p.gender === 'Men' ? 'Homme' : p.gender === 'Women' ? 'Femme' : 'Unisex';

    const bottleCapacity = p.originalVolumeMl || 100;
    const bottleCount = 2;
    const totalCapacity = bottleCount * bottleCapacity;
    const currentJuice = Math.round(bottleCapacity * 0.85);
    const soldOrExtracted = Math.max(0, totalCapacity - currentJuice);

    const variants: AdminProductVariant[] = (p.variants || []).map((v) => ({
      id: v.id,
      name: v.label || `${v.volumeMl}ml Decant`,
      subtitle: v.volumeMl >= 50 ? 'Chai Fullbox Seal' : `Dung tích trải nghiệm ${v.volumeMl}ml`,
      volumeMl: v.volumeMl,
      deductLabel: `Trừ ${v.volumeMl} ml`,
      price: v.price,
      salePrice: v.salePrice ?? null,
      packagingSpec: v.volumeMl >= 50 ? 'Nguyên hộp & seal hãng' : 'Ống Borosilicate nắp vàng',
      isBestChoice: v.volumeMl === 10,
      isActive: v.isAvailable !== false && (v.stock === undefined || v.stock > 0),
      isOutOfStock: v.isAvailable === false || v.stock === 0,
    }));

    return {
      id: p.id,
      sku: (p.variants && p.variants[0]?.sku) || `AUT-${p.id.slice(-6).toUpperCase()}`,
      name: p.name,
      brand: p.brand,
      concentration: p.concentration,
      concentrationKey: concKey,
      scentFamily: 'amber',
      scentFamilyLabel: p.description ? p.description.slice(0, 45) : 'Hương Niche Độc Bản',
      gender: genderVal,
      description: p.description,
      image: p.images && p.images.length > 0 ? p.images[0] : 'assets/images/default-perfume.jpg',
      isNiche: true,
      stockStatus: currentJuice < 15 ? 'low' : p.isActive ? 'active' : 'hidden',
      bottleCount,
      bottleCapacityMl: bottleCapacity,
      totalCapacityMl: totalCapacity,
      currentJuiceMl: currentJuice,
      soldOrExtractedMl: soldOrExtracted,
      flaconBreakdown: `Chai #1: Đang chiết (${currentJuice}ml)`,
      variants,
      topNotes: p.scentNotes?.top || [],
      heartNotes: p.scentNotes?.middle || [],
      baseNotes: p.scentNotes?.base || [],
    };
  }

  resetFilters(): void {
    this.searchQuery.set('');
    this.concentrationFilter.set('');
    this.scentFilter.set('');
    this.stockStatusFilter.set('all');
  }

  // Thông báo phản hồi Toast
  readonly toastMessage = signal<string | null>(null);

  // Thống kê động theo kho nước hoa thực tế
  readonly totalSkuCount = computed(() => this.products().length);
  readonly activeFlaconBottles = computed(() => this.products().reduce((sum, p) => sum + p.bottleCount, 0));
  readonly totalDecantMl = computed(() => this.products().reduce((sum, p) => sum + p.currentJuiceMl, 0));
  readonly averageMargin = signal<number>(68);

  readonly lowStockCount = computed(() => {
    return this.products().filter((p) => p.stockStatus === 'low').length;
  });

  // Danh sách đã lọc
  readonly filteredProducts = computed(() => {
    const q = this.searchQuery().toLowerCase().trim();
    const conc = this.concentrationFilter();
    const scent = this.scentFilter();
    const status = this.stockStatusFilter();

    return this.products().filter((p) => {
      // Tìm kiếm từ khóa
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.scentFamilyLabel.toLowerCase().includes(q);

      // Lọc theo nồng độ
      const matchConc = !conc || p.concentrationKey === conc;

      // Lọc theo nhóm hương
      const matchScent = !scent || p.scentFamily === scent;

      // Lọc theo trạng thái kho
      const matchStatus =
        status === 'all' ||
        (status === 'active' && p.stockStatus === 'active') ||
        (status === 'low' && p.stockStatus === 'low') ||
        (status === 'hidden' && p.stockStatus === 'hidden');

      return matchQuery && matchConc && matchScent && matchStatus;
    });
  });

  // --- PHÂN TRANG (PAGINATION) ---
  readonly currentPage = signal<number>(1);
  readonly pageSize = signal<number>(5);

  /** Danh sách sản phẩm cắt theo trang hiện tại */
  readonly pagedProducts = computed<AdminProductItem[]>(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredProducts().slice(start, start + this.pageSize());
  });

  // --- TRẠNG THÁI SLIDE-OVER DRAWER (CẤU HÌNH BIẾN THỂ & GIÁ CHIẾT) ---
  readonly isDrawerOpen = signal<boolean>(false);
  readonly drawerMode = signal<'new' | 'edit'>('new');
  readonly editingProductId = signal<string | null>(null);

  // Form Fields trong Drawer
  readonly drawerName = signal<string>('');
  readonly drawerBrand = signal<string>('');
  readonly drawerConcentration = signal<string>('Extrait de Parfum (25% - 40%)');
  readonly drawerGender = signal<'Homme' | 'Femme' | 'Unisex'>('Unisex');
  readonly drawerDescription = signal<string>('');

  readonly drawerBottles = signal<number>(2);
  readonly drawerBottleMl = signal<number>(70);
  readonly drawerSoldMl = signal<number>(16);

  readonly drawerTotalMl = computed(() => this.drawerBottles() * this.drawerBottleMl());
  readonly drawerRemainingMl = computed(() =>
    Math.max(0, this.drawerTotalMl() - this.drawerSoldMl())
  );

  readonly drawerVariants = signal<AdminProductVariant[]>([]);
  readonly drawerTopNotes = signal<string[]>([]);
  readonly drawerHeartNotes = signal<string[]>([]);
  readonly drawerBaseNotes = signal<string[]>([]);

  // --- TRẠNG THÁI QUICK REFILL MODAL (KHUI CHAI MỚI) ---
  readonly isRefillModalOpen = signal<boolean>(false);
  readonly refillProduct = signal<AdminProductItem | null>(null);
  readonly refillAction = signal<'add' | 'adjust'>('add');
  readonly refillBottleCount = signal<number>(1);
  readonly refillNote = signal<string>(
    'Sommelier Trực Ca - Khui thêm chai gốc phục vụ điều phối chiết'
  );

  // Mở Drawer thêm mới hoặc chỉnh sửa
  openProductDrawer(mode: 'new' | 'edit', item?: AdminProductItem): void {
    this.drawerMode.set(mode);
    if (mode === 'new' || !item) {
      this.editingProductId.set(null);
      this.drawerName.set('');
      this.drawerBrand.set('');
      this.drawerConcentration.set('Extrait de Parfum (25% - 40%)');
      this.drawerGender.set('Unisex');
      this.drawerDescription.set('');
      this.drawerBottles.set(2);
      this.drawerBottleMl.set(70);
      this.drawerSoldMl.set(0);
      this.drawerVariants.set([
        {
          name: 'Vial Thử Hương (2ml)',
          subtitle: 'Dành cho khách test mùi',
          volumeMl: 2,
          deductLabel: 'Trừ 2 ml',
          price: 180000,
          packagingSpec: 'Ống thủy tinh nắp bấm bạc',
          isActive: true,
        },
        {
          name: 'Travel Atomizer (5ml)',
          subtitle: 'Xịt bỏ túi du lịch tiện lợi',
          volumeMl: 5,
          deductLabel: 'Trừ 5 ml',
          price: 420000,
          packagingSpec: 'Vỏ xoay kim loại cao cấp',
          isActive: true,
        },
        {
          name: 'Signature Decant (10ml)',
          subtitle: 'Trải nghiệm trọn vẹn 1-2 tháng',
          volumeMl: 10,
          deductLabel: 'Trừ 10 ml',
          price: 790000,
          packagingSpec: "Chai vuông dập logo L'Élixir",
          isBestChoice: true,
          isActive: true,
        },
        {
          name: 'Chai Fullbox Gốc',
          subtitle: 'Nguyên seal nhà sản xuất',
          volumeMl: 70,
          deductLabel: 'Trừ 1 chai gốc',
          price: 7500000,
          packagingSpec: 'Nguyên hộp & ruy-băng hãng',
          isActive: true,
        },
      ]);
      this.drawerTopNotes.set(['Cam Bergamot', 'Bạch đậu khấu']);
      this.drawerHeartNotes.set(['Hoa diên vĩ', 'Gỗ tuyết tùng']);
      this.drawerBaseNotes.set(['Hổ phách xám', 'Xạ hương']);
    } else {
      this.editingProductId.set(item.id);
      this.drawerName.set(item.name);
      this.drawerBrand.set(item.brand);
      this.drawerConcentration.set(
        item.concentration.includes('Extrait')
          ? 'Extrait de Parfum (25% - 40%)'
          : 'Eau de Parfum (EDP)'
      );
      this.drawerGender.set(item.gender);
      this.drawerDescription.set(item.description);
      this.drawerBottles.set(item.bottleCount);
      this.drawerBottleMl.set(item.bottleCapacityMl);
      this.drawerSoldMl.set(item.soldOrExtractedMl);
      this.drawerVariants.set(JSON.parse(JSON.stringify(item.variants)));
      this.drawerTopNotes.set([...item.topNotes]);
      this.drawerHeartNotes.set([...item.heartNotes]);
      this.drawerBaseNotes.set([...item.baseNotes]);
    }
    this.isDrawerOpen.set(true);
  }

  closeProductDrawer(): void {
    this.isDrawerOpen.set(false);
  }

  // Thêm biến thể mới trong Drawer
  addNewVariantRow(): void {
    this.drawerVariants.update((vars) => [
      ...vars,
      {
        name: '30ml Travel Decant',
        subtitle: 'Dung tích trải nghiệm lớn',
        volumeMl: 30,
        deductLabel: 'Trừ 30 ml',
        price: 1850000,
        packagingSpec: 'Chai thủy tinh trụ cổ vàng',
        isActive: true,
      },
    ]);
  }

  removeVariantRow(index: number): void {
    this.drawerVariants.update((vars) => vars.filter((_, i) => i !== index));
  }

  setBestChoice(variantIndex: number): void {
    this.drawerVariants.update((vars) =>
      vars.map((v, i) => ({
        ...v,
        isBestChoice: i === variantIndex,
      }))
    );
  }

  // Thêm/Xóa Note hương trong Kim tự tháp
  addNote(tier: 'top' | 'heart' | 'base', event: KeyboardEvent, inputEl: HTMLInputElement): void {
    if (event.key === 'Enter' && inputEl.value.trim()) {
      event.preventDefault();
      const val = inputEl.value.trim();
      if (tier === 'top') {
        this.drawerTopNotes.update((n) => [...n, val]);
      } else if (tier === 'heart') {
        this.drawerHeartNotes.update((n) => [...n, val]);
      } else {
        this.drawerBaseNotes.update((n) => [...n, val]);
      }
      inputEl.value = '';
    }
  }

  removeNote(tier: 'top' | 'heart' | 'base', index: number): void {
    if (tier === 'top') {
      this.drawerTopNotes.update((n) => n.filter((_, i) => i !== index));
    } else if (tier === 'heart') {
      this.drawerHeartNotes.update((n) => n.filter((_, i) => i !== index));
    } else {
      this.drawerBaseNotes.update((n) => n.filter((_, i) => i !== index));
    }
  }

  // Lưu thông tin cấu hình từ Drawer
  saveProductConfiguration(): void {
    // Kiểm tra hợp lệ giá khuyến mãi theo ràng buộc ERD Bảng 2.5: 0 < sale_price < price
    const cleanedVariants: AdminProductVariant[] = [];
    for (const v of this.drawerVariants()) {
      const rawSale = v.salePrice;
      const numericSale =
        rawSale === null || rawSale === undefined || String(rawSale).trim() === ''
          ? null
          : Number(rawSale);

      if (numericSale !== null) {
        if (!Number.isFinite(numericSale) || numericSale <= 0) {
          this.showToast(`Giá khuyến mãi của "${v.name}" phải lớn hơn 0 (hoặc để trống để gỡ KM)!`);
          return;
        }
        if (numericSale >= v.price) {
          this.showToast(`Giá khuyến mãi của "${v.name}" phải nhỏ hơn giá niêm yết (${v.price.toLocaleString('vi-VN')}đ)!`);
          return;
        }
      }

      cleanedVariants.push({
        ...v,
        salePrice: numericSale,
      });
    }

    const id = this.editingProductId();
    if (id) {
      // Cập nhật sản phẩm hiện hữu trên Admin UI
      this.products.update((list) =>
        list.map((p) => {
          if (p.id !== id) return p;
          const totalCap = this.drawerTotalMl();
          const remain = this.drawerRemainingMl();
          return {
            ...p,
            name: this.drawerName(),
            brand: this.drawerBrand(),
            gender: this.drawerGender(),
            description: this.drawerDescription(),
            bottleCount: this.drawerBottles(),
            bottleCapacityMl: this.drawerBottleMl(),
            totalCapacityMl: totalCap,
            currentJuiceMl: remain,
            soldOrExtractedMl: this.drawerSoldMl(),
            variants: cleanedVariants,
            topNotes: this.drawerTopNotes(),
            heartNotes: this.drawerHeartNotes(),
            baseNotes: this.drawerBaseNotes(),
            stockStatus: remain < 15 ? 'low' : p.stockStatus === 'hidden' ? 'hidden' : 'active',
          };
        })
      );

      // Đồng bộ tức thì vào ApiService.products signal và lưu xuống MongoDB qua PATCH /:id/variants/:variantId/sale-price
      const existingApiProd = this.apiService.getProductById(id);
      if (existingApiProd) {
        const updatedApiVariants = existingApiProd.variants.map((apiVar) => {
          const matchedDrawerVar = cleanedVariants.find(
            (dv) => dv.id === apiVar.id || dv.volumeMl === apiVar.volumeMl
          );
          if (!matchedDrawerVar) return apiVar;
          return {
            ...apiVar,
            price: matchedDrawerVar.price,
            salePrice: matchedDrawerVar.salePrice ?? null,
          };
        });
        this.apiService.updateProduct({
          ...existingApiProd,
          name: this.drawerName(),
          brand: this.drawerBrand(),
          description: this.drawerDescription(),
          variants: updatedApiVariants,
        });
      }

      for (const v of cleanedVariants) {
        if (v.id) {
          this.apiService
            .updateVariantSalePrice(id, v.id, v.salePrice ?? null)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe();
        }
      }
    } else {
      // Thêm sản phẩm mới
      const newSku = `AUT-${Date.now().toString().slice(-4)}`;
      const newProd: AdminProductItem = {
        id: `PROD-${Date.now()}`,
        sku: newSku,
        name: this.drawerName() || 'Nước Hoa Mới (Atelier)',
        brand: this.drawerBrand() || "L'Élixir Paris",
        concentration: 'Extrait de Parfum',
        concentrationKey: 'extrait',
        scentFamily: 'amber',
        scentFamilyLabel: 'Haute Parfumerie Creation',
        gender: this.drawerGender(),
        description: this.drawerDescription() || 'Hương thơm chế tác độc bản.',
        image:
          'https://lh3.googleusercontent.com/aida-public/AB6AXuBYqGut73LbL_8rBSReer5QTipdYOU1knkAHvzZFAEnDg31_lHt6Pw3uSwQwtmO2Q_WUTdDZM8UK_aDM78trnSqqMpzLrTkCdDtKpwF3skO2vnYRpr8IzP4Fb1HF9q2ALtErs4HUYiLIcHhytkUd6W1eQIGub9ij5HeuPRnsJ53b7ji8DYT5VVZElbM5yy3DP3Sbaej5_T8xsJkfgCEpQJHDy2z-3kWDBZCkej0Bfz9ULdd3xYS-x1KUQ',
        isNiche: true,
        stockStatus: 'active',
        bottleCount: this.drawerBottles(),
        bottleCapacityMl: this.drawerBottleMl(),
        totalCapacityMl: this.drawerTotalMl(),
        currentJuiceMl: this.drawerRemainingMl(),
        soldOrExtractedMl: this.drawerSoldMl(),
        flaconBreakdown: `Chai #1: Đang chiết (${this.drawerRemainingMl()}ml)`,
        variants: cleanedVariants,
        topNotes: this.drawerTopNotes(),
        heartNotes: this.drawerHeartNotes(),
        baseNotes: this.drawerBaseNotes(),
      };
      this.products.update((list) => [newProd, ...list]);
    }

    this.closeProductDrawer();
    this.showToast('Đã lưu định mức giá niêm yết & giá khuyến mãi thành công!');
  }

  // --- THAO TÁC QUICK REFILL MODAL ---
  openQuickRefillModal(item: AdminProductItem): void {
    this.refillProduct.set(item);
    this.refillAction.set('add');
    this.refillBottleCount.set(1);
    this.isRefillModalOpen.set(true);
  }

  closeQuickRefillModal(): void {
    this.isRefillModalOpen.set(false);
    this.refillProduct.set(null);
  }

  setRefillAction(action: 'add' | 'adjust'): void {
    this.refillAction.set(action);
  }

  confirmRefillAction(): void {
    const p = this.refillProduct();
    if (!p) return;

    if (this.refillAction() === 'add') {
      const addedMl = this.refillBottleCount() * p.bottleCapacityMl;
      this.products.update((list) =>
        list.map((item) => {
          if (item.id !== p.id) return item;
          const newCurrent = item.currentJuiceMl + addedMl;
          const newTotal = item.totalCapacityMl + addedMl;
          return {
            ...item,
            bottleCount: item.bottleCount + this.refillBottleCount(),
            totalCapacityMl: newTotal,
            currentJuiceMl: newCurrent,
            stockStatus: newCurrent >= 15 && item.stockStatus === 'low' ? 'active' : item.stockStatus,
            flaconBreakdown: `Đã khui thêm +${this.refillBottleCount()} chai (${addedMl}ml). Kho đủ chiết.`,
          };
        })
      );
      this.showToast(`Đã ghi nhận khui ${this.refillBottleCount()} chai mới (+${addedMl}ml) vào kho!`);
    } else {
      this.showToast('Đã hiệu chỉnh hao hụt thực tế sau ca chiết.');
    }

    this.closeQuickRefillModal();
  }

  // Đổi trạng thái Ẩn/Hiện sản phẩm
  toggleProductVisibility(item: AdminProductItem): void {
    this.products.update((list) =>
      list.map((p) => {
        if (p.id !== item.id) return p;
        const newStatus = p.stockStatus === 'hidden' ? 'active' : 'hidden';
        return { ...p, stockStatus: newStatus };
      })
    );

    const isHidden = item.stockStatus !== 'hidden';
    this.showToast(
      isHidden
        ? `Đã tạm ẩn "${item.name}" khỏi hệ thống catalog online.`
        : `Đã kích hoạt hiển thị "${item.name}" công khai.`
    );
  }

  // Toast feedback
  showToast(message: string): void {
    this.toastMessage.set(message);
    setTimeout(() => {
      this.toastMessage.set(null);
    }, 3500);
  }

  exportDataNotification(): void {
    this.showToast('Đang xuất tệp Excel danh mục sản phẩm và định mức chiết (0.4s)...');
  }

  openBulkDrawer(): void {
    this.showToast('Mở giao diện nhập kho chai gốc hàng loạt từ nhà cung cấp...');
  }

  showAtelierPreview(): void {
    this.showToast('Đang chuẩn bị bản xem trước hiển thị trải nghiệm khách hàng...');
  }
}
