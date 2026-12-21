/**
 * @file product-editor-drawer.component.ts
 * @description Modal chỉnh sửa / thêm mới Sản Phẩm & Biến Thể Dung Tích dùng chung 100% giữa
 * trang Quản Lý Sản Phẩm (/admin/products) và Bảng Điều Khiển Tổng Quan (/admin/dashboard).
 */

import {
  Component,
  ChangeDetectionStrategy,
  inject,
  input,
  output,
  signal,
  computed,
  effect,
  untracked,
  OnInit,
  DestroyRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Product, ProductFragranceLink } from '../../../../../core/models/product.model';
import { Category } from '../../../../../core/models/category.model';
import { BrandInfo } from '../../../../../core/models/brand.model';
import { FragranceNote } from '../../../../../core/models/fragrance.model';
import { ApiService } from '../../../../../core/services/api.service';
import { CurrencyVndPipe } from '../../../../../shared/pipes/currency-vnd.pipe';
import {
  calculateDecantVariantPrice,
  getDecantPricingTier,
  resolveAnchorBottle,
  STANDARD_PERFUME_VOLUMES_ML,
  suggestNextPerfumeVolume,
} from '../../../../../core/utils/decant-pricing.util';
import {
  AdminProductItem,
  AdminProductTab,
  AdminProductVariant,
  mapProductToAdminItem,
} from '../../models/admin-product.model';

@Component({
  selector: 'app-admin-product-editor-drawer',
  imports: [CommonModule, FormsModule, CurrencyVndPipe],
  templateUrl: './product-editor-drawer.component.html',
  styleUrl: './product-editor-drawer.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onEscapeKey()',
  },
})
export class ProductEditorDrawerComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly destroyRef = inject(DestroyRef);

  /** Trạng thái mở/đóng modal */
  readonly isOpen = input<boolean>(false);

  /** Chế độ thêm mới hoặc chỉnh sửa */
  readonly mode = input<'new' | 'edit'>('edit');

  /** Sản phẩm cần sửa (bắt buộc khi mode = 'edit') */
  readonly product = input<AdminProductItem | null>(null);

  /** Tab mặc định khi tạo mới */
  readonly defaultType = input<AdminProductTab>('perfumes');

  /** Dung tích (ml) cần nhấn mạnh khi mở từ bảng Giám sát tồn kho Dashboard */
  readonly highlightVolumeMl = input<number | null>(null);

  readonly closed = output<void>();
  readonly saved = output<{ mode: 'new' | 'edit'; product: Product }>();
  readonly notify = output<string>();

  readonly categories = signal<Category[]>([]);
  readonly brandsList = signal<BrandInfo[]>([]);
  readonly fragrancesList = signal<FragranceNote[]>([]);
  readonly isSaving = signal<boolean>(false);

  readonly drawerType = signal<AdminProductTab>('perfumes');
  readonly editingProductId = signal<string | null>(null);

  readonly drawerName = signal<string>('');
  readonly drawerSlug = signal<string>('');
  readonly drawerBrandId = signal<string>('');
  readonly drawerBrand = signal<string>('');
  readonly drawerCategoryId = signal<string>('');
  readonly drawerConcentration = signal<'EDC' | 'EDT' | 'EDP' | 'Parfum' | 'Extrait'>('EDP');
  readonly drawerGender = signal<'MALE' | 'FEMALE' | 'UNISEX'>('UNISEX');
  readonly drawerIsHot = signal<boolean>(false);
  readonly drawerIsActive = signal<boolean>(true);
  readonly drawerDescription = signal<string>('');
  readonly drawerVariants = signal<AdminProductVariant[]>([]);
  readonly standardPerfumeVolumes = STANDARD_PERFUME_VOLUMES_ML;
  readonly drawerTopNotes = signal<string[]>([]);
  readonly drawerHeartNotes = signal<string[]>([]);
  readonly drawerBaseNotes = signal<string[]>([]);
  readonly drawerFragranceLinks = signal<ProductFragranceLink[]>([]);
  readonly drawerSelectedPerfumeNames = signal<string[]>([]);
  readonly drawerImages = signal<string[]>([]);
  readonly newImageUrl = signal<string>('');

  readonly perfumeItems = computed<AdminProductItem[]>(() =>
    (this.apiService.products() || [])
      .map((p) => mapProductToAdminItem(p))
      .filter((p) => p.categoryId !== 'CAT-COFFRET' && p.categoryId !== 'CAT-ACCESSORY')
  );

  readonly availableBrands = computed<string[]>(() => {
    const set = new Set<string>();
    for (const p of this.perfumeItems()) {
      if (p.brand) set.add(p.brand);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  });

  constructor() {
    effect(() => {
      const open = this.isOpen();
      const currentMode = this.mode();
      const item = this.product();
      const defType = this.defaultType();
      if (!open) return;
      untracked(() => this.initializeForm(currentMode, item, defType));
    });
  }

  ngOnInit(): void {
    this.apiService
      .getCategories()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((cats) => {
        if (cats && cats.length > 0) {
          this.categories.set(cats);
        }
      });

    this.apiService
      .fetchBrands(true)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((brands) => {
        if (brands && brands.length > 0) {
          this.brandsList.set(brands);
          // Nếu modal đang mở ở chế độ sửa mà brandId chưa khớp do brandsList vừa tải xong
          if (this.isOpen() && !this.drawerBrandId() && this.drawerBrand()) {
            const matched = brands.find(
              (b) => b.name.toLowerCase() === this.drawerBrand().toLowerCase()
            );
            if (matched) {
              this.drawerBrandId.set(matched.id);
            }
          }
        }
      });

    this.apiService
      .getFragrances(true)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((frags) => {
        if (frags && frags.length > 0) {
          this.fragrancesList.set(frags);
        }
      });
  }

  onEscapeKey(): void {
    if (this.isOpen() && !this.isSaving()) {
      this.close();
    }
  }

  close(): void {
    this.closed.emit();
  }

  private initializeForm(
    mode: 'new' | 'edit',
    item: AdminProductItem | null,
    defaultType: AdminProductTab
  ): void {
    this.newImageUrl.set('');

    const targetType: AdminProductTab =
      mode === 'edit' && item
        ? item.categoryId === 'CAT-COFFRET'
          ? 'coffret'
          : item.categoryId === 'CAT-ACCESSORY'
            ? 'accessories'
            : 'perfumes'
        : defaultType;
    this.drawerType.set(targetType);

    if (mode === 'new' || !item) {
      this.editingProductId.set(null);
      this.drawerName.set('');
      this.drawerSlug.set('');
      this.drawerBrandId.set('');
      this.drawerIsHot.set(false);
      this.drawerIsActive.set(true);
      this.drawerDescription.set('');
      this.drawerImages.set([]);
      this.drawerFragranceLinks.set([]);
      this.drawerSelectedPerfumeNames.set([]);

      if (targetType === 'coffret') {
        this.drawerBrand.set('Authentic Atelier');
        this.drawerCategoryId.set('CAT-COFFRET');
        this.drawerConcentration.set('EDP');
        this.drawerGender.set('UNISEX');
        this.drawerVariants.set([
          { sku: 'COFFRET-3X2ML', name: 'Hộp 3×2ml', volumeMl: 6, price: 420000, stock: 25, isActive: true },
          { sku: 'COFFRET-3X5ML', name: 'Hộp 3×5ml', volumeMl: 15, price: 890000, stock: 15, isActive: true },
        ]);
        this.drawerTopNotes.set([]);
        this.drawerHeartNotes.set([]);
        this.drawerBaseNotes.set([]);
      } else if (targetType === 'accessories') {
        this.drawerBrand.set('Authentic Atelier');
        this.drawerCategoryId.set('CAT-ACCESSORY');
        this.drawerConcentration.set('EDP');
        this.drawerGender.set('UNISEX');
        this.drawerVariants.set([
          { sku: 'ACC-5ML', name: 'Vỏ chiết 5ml Mạ Vàng', volumeMl: 5, price: 95000, stock: 50, isActive: true },
          { sku: 'ACC-10ML', name: 'Vỏ chiết 10ml Mạ Vàng', volumeMl: 10, price: 120000, stock: 50, isActive: true },
        ]);
        this.drawerTopNotes.set([]);
        this.drawerHeartNotes.set([]);
        this.drawerBaseNotes.set([]);
      } else {
        this.drawerBrand.set('');
        this.drawerCategoryId.set('CAT-UNISEX');
        this.drawerConcentration.set('EDP');
        this.drawerGender.set('UNISEX');
        const defaultAnchor = { volumeMl: 100, priceVnd: 5400000 };
        this.drawerVariants.set(
          STANDARD_PERFUME_VOLUMES_ML.map((vol) => ({
            sku: `NEW-${vol}ML`,
            name: `${vol}ml`,
            volumeMl: vol,
            price: calculateDecantVariantPrice(vol, defaultAnchor),
            stock: vol >= 50 ? 10 : 25,
            isActive: true,
          }))
        );
        this.drawerTopNotes.set(['Cam Bergamot']);
        this.drawerHeartNotes.set(['Hoa diên vĩ']);
        this.drawerBaseNotes.set(['Gỗ tuyết tùng']);
      }
      return;
    }

    this.editingProductId.set(item.id);
    this.drawerName.set(item.name);
    this.drawerSlug.set(item.slug || '');
    const matchedBrand =
      this.brandsList().find((b) => b.id === item.brandId) ||
      this.brandsList().find((b) => b.name.toLowerCase() === item.brand.toLowerCase());
    this.drawerBrandId.set(item.brandId || matchedBrand?.id || '');
    this.drawerBrand.set(item.brand);
    this.drawerCategoryId.set(item.categoryId || '');
    this.drawerConcentration.set(item.concentration);
    this.drawerGender.set(item.gender);
    this.drawerIsHot.set(item.isHot);
    this.drawerIsActive.set(item.isActive);
    this.drawerDescription.set(item.description);

    const sortedEditVars: AdminProductVariant[] = JSON.parse(JSON.stringify(item.variants));
    if (targetType === 'perfumes') {
      sortedEditVars.sort((a, b) => Number(a.volumeMl) - Number(b.volumeMl));
    }
    this.drawerVariants.set(sortedEditVars);
    this.drawerTopNotes.set([...item.topNotes]);
    this.drawerHeartNotes.set([...item.heartNotes]);
    this.drawerBaseNotes.set([...item.baseNotes]);
    this.drawerImages.set([...item.images]);
    this.drawerFragranceLinks.set([]);

    if (targetType === 'perfumes') {
      this.apiService
        .getProductFragrances(item.id)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((links) => {
          this.drawerFragranceLinks.set(links || []);
        });
    }

    if (targetType === 'coffret') {
      const matchedNames = this.perfumeItems()
        .map((p) => p.name)
        .filter((name) => item.description.toLowerCase().includes(name.toLowerCase()));
      this.drawerSelectedPerfumeNames.set(matchedNames);
    } else {
      this.drawerSelectedPerfumeNames.set([]);
    }
  }

  onDrawerBrandIdChange(brandId: string): void {
    this.drawerBrandId.set(brandId);
    const matched = this.brandsList().find((b) => b.id === brandId);
    if (matched) {
      this.drawerBrand.set(matched.name);
    }
  }

  generateDrawerSlug(): void {
    const raw = this.drawerName()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'd')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    if (raw) {
      this.drawerSlug.set(raw);
    }
  }

  addFragranceLink(layer: 'TOP' | 'HEART' | 'BASE', fragranceId: string): void {
    const id = fragranceId.trim();
    if (!id) return;
    const exists = this.drawerFragranceLinks().some(
      (l) => l.fragranceId === id && l.scentLayer === layer
    );
    if (exists) return;
    this.drawerFragranceLinks.update((list) => [...list, { fragranceId: id, scentLayer: layer }]);
    const frag = this.fragrancesList().find((f) => f.id === id);
    if (frag) {
      if (layer === 'TOP' && !this.drawerTopNotes().includes(frag.name)) {
        this.drawerTopNotes.update((n) => [...n, frag.name]);
      } else if (layer === 'HEART' && !this.drawerHeartNotes().includes(frag.name)) {
        this.drawerHeartNotes.update((n) => [...n, frag.name]);
      } else if (layer === 'BASE' && !this.drawerBaseNotes().includes(frag.name)) {
        this.drawerBaseNotes.update((n) => [...n, frag.name]);
      }
    }
  }

  removeFragranceLink(layer: 'TOP' | 'HEART' | 'BASE', fragranceId: string): void {
    this.drawerFragranceLinks.update((list) =>
      list.filter((l) => !(l.fragranceId === fragranceId && l.scentLayer === layer))
    );
  }

  getFragranceLinksByLayer(layer: 'TOP' | 'HEART' | 'BASE'): ProductFragranceLink[] {
    return this.drawerFragranceLinks().filter((l) => l.scentLayer === layer);
  }

  getFragranceNameById(fragranceId: string): string {
    return this.fragrancesList().find((f) => f.id === fragranceId)?.name || fragranceId;
  }

  moveDrawerImage(index: number, delta: -1 | 1): void {
    this.drawerImages.update((imgs) => {
      const target = index + delta;
      if (target < 0 || target >= imgs.length) return imgs;
      const copy = [...imgs];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
  }

  toggleCoffretPerfume(perfumeName: string): void {
    this.drawerSelectedPerfumeNames.update((list) =>
      list.includes(perfumeName) ? list.filter((n) => n !== perfumeName) : [...list, perfumeName]
    );
  }

  addNewVariantRow(): void {
    const baseSku = (this.drawerName() || 'PROD')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 8);
    const type = this.drawerType();

    if (type === 'coffret') {
      this.drawerVariants.update((vars) => [
        ...vars,
        {
          sku: `${baseSku || 'COF'}-${vars.length + 1}`,
          name: 'Hộp 5×2ml',
          volumeMl: 10,
          price: 650000,
          stock: 20,
          isActive: true,
        },
      ]);
      return;
    }

    if (type === 'accessories') {
      this.drawerVariants.update((vars) => [
        ...vars,
        {
          sku: `${baseSku || 'ACC'}-${vars.length + 1}`,
          name: 'Phân loại mới (10ml)',
          volumeMl: 10,
          price: 150000,
          stock: 30,
          isActive: true,
        },
      ]);
      return;
    }

    const existing = this.drawerVariants();
    const nextVol = suggestNextPerfumeVolume(existing.map((v) => v.volumeMl));
    const anchor = resolveAnchorBottle(existing) ?? { volumeMl: 100, priceVnd: 5000000 };
    const autoPrice = calculateDecantVariantPrice(nextVol, anchor);

    this.drawerVariants.update((vars) => [
      ...vars,
      {
        sku: `${baseSku || 'AUT'}-${nextVol}ML`,
        name: `${nextVol}ml`,
        volumeMl: nextVol,
        price: autoPrice,
        stock: nextVol >= 50 ? 10 : 25,
        isActive: true,
      },
    ]);
  }

  hasStandardVolume(vol: number): boolean {
    return this.drawerVariants().some((v) => Math.round(Number(v.volumeMl)) === vol);
  }

  addQuickStandardVolume(vol: number): void {
    if (this.hasStandardVolume(vol)) return;
    const baseSku = (this.drawerName() || 'AUT')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 8);
    const anchor = resolveAnchorBottle(this.drawerVariants()) ?? { volumeMl: 100, priceVnd: 5000000 };
    const autoPrice = calculateDecantVariantPrice(vol, anchor);

    this.drawerVariants.update((vars) =>
      [
        ...vars,
        {
          sku: `${baseSku || 'AUT'}-${vol}ML`,
          name: `${vol}ml`,
          volumeMl: vol,
          price: autoPrice,
          stock: vol >= 50 ? 10 : 25,
          isActive: true,
        },
      ].sort((a, b) => Number(a.volumeMl) - Number(b.volumeMl))
    );
  }

  getVariantTierBadge(volumeMl: number): string {
    const vol = Number(volumeMl) || 0;
    if (vol >= 50) return 'Fullbox gốc';
    const tier = getDecantPricingTier(vol);
    if (vol <= 2) return `Sample ×${tier.multiplier}`;
    if (vol <= 5) return `Chiết ×${tier.multiplier}`;
    if (vol <= 10) return `Chủ lực ×${tier.multiplier}`;
    return `Chiết ×${tier.multiplier}`;
  }

  getPricePerMl(v: AdminProductVariant): number {
    const vol = Math.max(1, Number(v.volumeMl) || 1);
    const price = Math.max(0, Number(v.price) || 0);
    return Math.round(price / vol);
  }

  /**
   * Khi nhập giá tiền vào dòng Fullbox (≥ 50ml), tự động tính lại ngay giá cho toàn bộ biến thể chiết (< 50ml).
   */
  onVariantPriceChange(index: number, rawPrice: number): void {
    const nextPrice = Math.max(0, Number(rawPrice) || 0);
    const current = this.drawerVariants();
    const target = current[index];
    if (!target) return;

    target.price = nextPrice;

    if (this.drawerType() === 'perfumes' && Number(target.volumeMl) >= 50 && nextPrice > 0) {
      const anchor = { volumeMl: Number(target.volumeMl), priceVnd: nextPrice };
      const updated = current.map((v, i) => {
        if (i === index || Number(v.volumeMl) >= 50) {
          return v;
        }
        return {
          ...v,
          price: calculateDecantVariantPrice(v.volumeMl, anchor),
        };
      });
      this.drawerVariants.set(updated);
      return;
    }

    this.drawerVariants.set([...current]);
  }

  /**
   * Tự động tính lại giá khi Admin thay đổi dung tích (ml) của một dòng biến thể nước hoa.
   */
  onVariantVolumeChange(index: number, rawVolume: number): void {
    const volumeMl = Math.max(1, Number(rawVolume) || 1);
    const current = this.drawerVariants();
    const target = current[index];
    if (!target) return;

    target.volumeMl = volumeMl;
    target.name = `${volumeMl}ml`;

    if (this.drawerType() === 'perfumes') {
      const otherVariants = current.filter((_, i) => i !== index);
      const anchor = resolveAnchorBottle(otherVariants) ?? resolveAnchorBottle(current);
      if (anchor && anchor.priceVnd > 0 && volumeMl < 50) {
        target.price = calculateDecantVariantPrice(volumeMl, anchor);
      }
      const baseSku = (this.drawerName() || 'AUT')
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 8);
      if (!target.sku || /^(AUT|NEW|[A-Z0-9]{1,8})-\d+ML$/i.test(target.sku)) {
        target.sku = `${baseSku || 'AUT'}-${volumeMl}ML`;
      }
    }

    this.drawerVariants.set([...current]);
  }

  removeVariantRow(index: number): void {
    if (this.drawerVariants().length <= 1) {
      this.notify.emit('Mỗi sản phẩm cần có ít nhất 1 biến thể dung tích.');
      return;
    }
    this.drawerVariants.update((vars) => vars.filter((_, i) => i !== index));
  }

  addDrawerImage(): void {
    const url = this.newImageUrl().trim();
    if (!url) return;
    if (!/^(https?:\/\/|\/|assets\/|data:image\/)/i.test(url)) {
      this.notify.emit('Vui lòng nhập đường dẫn ảnh hợp lệ (https://..., /images/... hoặc assets/...).');
      return;
    }
    this.drawerImages.update((imgs) => [...imgs, url]);
    this.newImageUrl.set('');
  }

  onDrawerImageFilesSelected(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    const files = Array.from(inputEl.files || []);
    if (files.length === 0) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    const maxSizeBytes = 2 * 1024 * 1024;
    let addedCount = 0;

    for (const file of files) {
      if (!allowedTypes.includes(file.type)) {
        this.notify.emit(`File "${file.name}" không hỗ trợ. Chỉ nhận ảnh JPG, PNG hoặc WebP.`);
        continue;
      }
      if (file.size > maxSizeBytes) {
        this.notify.emit(`Ảnh "${file.name}" vượt quá giới hạn 2MB.`);
        continue;
      }

      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          this.drawerImages.update((imgs) => [...imgs, reader.result as string]);
          addedCount++;
          if (addedCount === 1) {
            this.notify.emit('Đã thêm ảnh từ máy tính vào thư viện sản phẩm.');
          }
        }
      };
      reader.readAsDataURL(file);
    }

    inputEl.value = '';
  }

  setPrimaryDrawerImage(index: number): void {
    this.drawerImages.update((imgs) => {
      if (index <= 0 || index >= imgs.length) return imgs;
      const copy = [...imgs];
      const [chosen] = copy.splice(index, 1);
      return [chosen, ...copy];
    });
  }

  removeDrawerImage(index: number): void {
    this.drawerImages.update((imgs) => imgs.filter((_, i) => i !== index));
  }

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

  /**
   * Lưu cấu hình sản phẩm, tồn kho & giá biến thể trực tiếp xuống MongoDB (POST / PUT /api/v1/perfumes)
   */
  saveProductConfiguration(): void {
    if (this.isSaving()) return;
    if (!this.drawerName().trim() || !this.drawerBrand().trim()) {
      this.notify.emit('Vui lòng nhập đầy đủ Tên sản phẩm và Thương hiệu!');
      return;
    }
    if (this.drawerVariants().length === 0) {
      this.notify.emit('Sản phẩm cần có ít nhất 1 biến thể dung tích!');
      return;
    }

    const type = this.drawerType();
    const cleanedVariants: AdminProductVariant[] = [];
    const seenVolumes = new Set<number>();
    const seenSkus = new Set<string>();

    for (const v of this.drawerVariants()) {
      const rawVol = Number(v.volumeMl) || 10;
      const volumeMl = Math.max(1, rawVol);
      const labelText = (v.name || '').trim() || `${volumeMl}ml`;
      const skuClean = (v.sku || '').trim().toUpperCase();
      const price = Number(v.price) || 0;
      const stock = Math.max(0, Math.floor(Number(v.stock) || 0));

      if (type === 'perfumes' && seenVolumes.has(volumeMl)) {
        this.notify.emit(
          `Trùng lặp dung tích ${volumeMl}ml! Mỗi sản phẩm chỉ có 1 biến thể cho mỗi dung tích (ERD 2.5).`
        );
        return;
      }
      seenVolumes.add(volumeMl);

      if (skuClean && seenSkus.has(skuClean)) {
        this.notify.emit(`Trùng lặp mã SKU "${skuClean}" trong danh sách biến thể.`);
        return;
      }
      if (skuClean) seenSkus.add(skuClean);

      cleanedVariants.push({
        ...v,
        sku: skuClean || `${(this.drawerSlug() || 'AUT').slice(0, 8).toUpperCase()}-${volumeMl}ML`,
        volumeMl,
        name: type === 'perfumes' ? `${volumeMl}ml` : labelText,
        price,
        stock,
      });
    }

    if (type === 'perfumes') {
      cleanedVariants.sort((a, b) => a.volumeMl - b.volumeMl);
      this.drawerVariants.set(cleanedVariants);
    }

    const apiGender =
      this.drawerGender() === 'MALE' ? 'Men' : this.drawerGender() === 'FEMALE' ? 'Women' : 'Unisex';

    let finalDescription = this.drawerDescription().trim();
    if (type === 'coffret') {
      const picked = this.drawerSelectedPerfumeNames();
      const pickedText = picked.length > 0 ? `Tuyển tập gồm: ${picked.join(', ')}.` : '';
      if (pickedText && !finalDescription.includes('Tuyển tập gồm:')) {
        finalDescription = finalDescription ? `${pickedText} ${finalDescription}` : pickedText;
      }
      if (!finalDescription) {
        finalDescription = 'Hộp quà tặng tuyển tập trải nghiệm mùi hương kèm hộp nhung & thiệp sáp Authentic.';
      }
    } else if (type === 'accessories') {
      if (!finalDescription) {
        finalDescription = 'Phụ kiện san chiết & bảo vệ ống chiết chế tác thủ công cao cấp từ Authentic Atelier.';
      }
    } else if (!finalDescription) {
      finalDescription = 'Hương thơm chế tác cao cấp.';
    }

    const fallbackGenderCatId =
      apiGender === 'Men' ? 'CAT-MEN' : apiGender === 'Women' ? 'CAT-WOMEN' : 'CAT-UNISEX';
    const finalCategoryId =
      type === 'coffret'
        ? 'CAT-COFFRET'
        : type === 'accessories'
          ? 'CAT-ACCESSORY'
          : this.drawerCategoryId() || fallbackGenderCatId;

    const productImages = this.drawerImages().map((link, idx) => ({
      link,
      isPrimary: idx === 0,
      sortOrder: idx,
    }));

    const payload: Record<string, unknown> = {
      name: this.drawerName().trim(),
      slug: this.drawerSlug().trim() || undefined,
      brandId: this.drawerBrandId() || undefined,
      brand: this.drawerBrand().trim(),
      categoryId: finalCategoryId,
      concentration: type === 'perfumes' ? this.drawerConcentration() : 'EDP',
      gender: type === 'perfumes' ? apiGender : 'Unisex',
      description: finalDescription,
      isHot: this.drawerIsHot(),
      isFeatured: this.drawerIsHot(),
      isActive: this.drawerIsActive(),
      images: this.drawerImages(),
      productImages,
      thumbnail: this.drawerImages()[0] || 'assets/images/default-perfume.jpg',
      scentNotes:
        type === 'perfumes'
          ? {
              topNotes: this.drawerTopNotes(),
              heartNotes: this.drawerHeartNotes(),
              baseNotes: this.drawerBaseNotes(),
            }
          : { topNotes: [], heartNotes: [], baseNotes: [] },
      variants: cleanedVariants.map((v) => ({
        id: v.id,
        sku: v.sku.trim(),
        barcode: v.sku.trim(),
        label: type === 'perfumes' ? `${v.volumeMl}ml ${v.volumeMl < 50 ? 'Chiết' : 'Fullbox'}` : v.name,
        volumeMl: v.volumeMl,
        isDecant: type === 'perfumes' ? v.volumeMl < 50 : true,
        price: v.price,
        stock: v.stock,
        isAvailable: v.stock > 0 && v.isActive,
        isActive: v.isActive,
      })),
    };

    const id = this.editingProductId();
    const fragLinksToSave = this.drawerFragranceLinks().map((l) => ({
      fragranceId: l.fragranceId,
      scentLayer: l.scentLayer,
    }));
    this.isSaving.set(true);

    if (id) {
      this.apiService
        .updatePerfumeApi(id, payload)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((updated) => {
          this.isSaving.set(false);
          if (updated) {
            if (type === 'perfumes') {
              this.apiService
                .replaceProductFragrances(id, fragLinksToSave)
                .pipe(takeUntilDestroyed(this.destroyRef))
                .subscribe();
            }
            this.saved.emit({ mode: 'edit', product: updated });
            this.notify.emit(`Đã lưu cập nhật "${updated.name}" vào MongoDB thành công!`);
            this.close();
          } else {
            this.notify.emit('Không thể lưu lên máy chủ. Vui lòng kiểm tra kết nối Backend và thử lại.');
          }
        });
    } else {
      this.apiService
        .createPerfumeApi(payload)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((created) => {
          this.isSaving.set(false);
          if (created) {
            if (type === 'perfumes' && fragLinksToSave.length > 0) {
              this.apiService
                .replaceProductFragrances(created.id, fragLinksToSave)
                .pipe(takeUntilDestroyed(this.destroyRef))
                .subscribe();
            }
            this.saved.emit({ mode: 'new', product: created });
            this.notify.emit(`Đã thêm mới "${created.name}" vào cơ sở dữ liệu thành công!`);
            this.close();
          } else {
            this.notify.emit('Không thể tạo sản phẩm mới trên máy chủ. Vui lòng kiểm tra kết nối Backend.');
          }
        });
    }
  }
}
