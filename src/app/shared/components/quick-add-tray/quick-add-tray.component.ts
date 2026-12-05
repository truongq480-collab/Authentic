import {
  Component,
  ChangeDetectionStrategy,
  PLATFORM_ID,
  inject,
  input,
  output,
  signal,
  computed,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { PerfumeVariant } from '../../../core/models/product.model';
import { CurrencyVndPipe } from '../../pipes/currency-vnd.pipe';

/**
 * @component QuickAddTrayComponent
 * @description Khay Quick-Add 2 cột tỷ lệ 1 : 3 tái sử dụng cho cả /products và Bestseller Trang Chủ.
 * - Cột 1 (1fr, trái): Nút biểu tượng Giỏ hàng cao trọn 2 hàng.
 * - Cột 2 (3fr, phải):
 *   + Hàng trên: Hiển thị tên & giá tiền động khi di chuột (Desktop) hoặc khi chạm chọn (Mobile).
 *   + Hàng dưới: 4 nút dung tích chiết (2ml, 5ml, 10ml, 20ml) đồng đều, không tô nổi sẵn 10ml.
 * - Desktop (hover + fine pointer): Rê chuột đổi giá, nhấp vào size -> thêm thẳng vào giỏ hàng.
 * - Mobile (touch / no hover): Chạm size để ghim & xem giá, chạm Cột 1 Giỏ hàng để thêm vào giỏ.
 */
@Component({
  selector: 'app-quick-add-tray',
  imports: [CurrencyVndPipe],
  templateUrl: './quick-add-tray.component.html',
  styleUrl: './quick-add-tray.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuickAddTrayComponent {
  private readonly platformId = inject(PLATFORM_ID);

  readonly variants = input.required<PerfumeVariant[]>();
  readonly productName = input<string>('');
  readonly addVariant = output<PerfumeVariant>();

  /** Dung tích đang rê chuột trên Desktop */
  readonly hoveredVariant = signal<PerfumeVariant | null>(null);

  /** Dung tích đang được chạm ghim trên Mobile */
  readonly selectedVariant = signal<PerfumeVariant | null>(null);

  /** Chuẩn hóa danh sách tối đa 4 dung tích đang mở bán (volume.is_active !== false) */
  readonly decantOptions = computed<PerfumeVariant[]>(() => {
    const all = (this.variants() || []).filter((v) => v.isActive !== false);
    const targetVolumes = [2, 5, 10, 20];
    const decants = all.filter((v) => v.isDecant);
    const ordered = targetVolumes
      .map((ml) => decants.find((v) => v.volumeMl === ml))
      .filter((v): v is PerfumeVariant => Boolean(v));

    if (ordered.length > 0) return ordered;
    return all.slice(0, 4);
  });

  readonly hasAvailableStock = computed<boolean>(() => {
    return this.decantOptions().some((v) => (v.stock ?? 0) > 0);
  });

  /** Biến thể đang hiển thị ở hàng trên (null = trống hoàn toàn) */
  readonly activeDisplayVariant = computed<PerfumeVariant | null>(() => {
    return this.hoveredVariant() ?? this.selectedVariant();
  });

  /** Phát hiện thiết bị có chuột (Desktop) hay cảm ứng (Mobile) */
  isDesktopPointer(): boolean {
    if (!isPlatformBrowser(this.platformId)) return true;
    return window.matchMedia?.('(hover: hover) and (pointer: fine)').matches ?? true;
  }

  onVariantEnter(variant: PerfumeVariant): void {
    if (this.isDesktopPointer()) {
      this.hoveredVariant.set(variant);
    }
  }

  onVariantLeave(): void {
    if (this.isDesktopPointer()) {
      this.hoveredVariant.set(null);
    }
  }

  onVariantClick(variant: PerfumeVariant, event: MouseEvent): void {
    event.stopPropagation();
    if ((variant.stock ?? 0) <= 0) return;
    // Nhấp chọn dung tích để ghim & xem giá; bấm nút giỏ hàng bên phải để thêm vào giỏ
    this.selectedVariant.set(variant);
  }

  onCartColumnClick(event: MouseEvent): void {
    event.stopPropagation();
    const opts = this.decantOptions().filter((v) => (v.stock ?? 0) > 0);
    const selected = this.selectedVariant();
    const hovered = this.hoveredVariant();
    const chosen =
      (selected && (selected.stock ?? 0) > 0 ? selected : null) ??
      (hovered && (hovered.stock ?? 0) > 0 ? hovered : null) ??
      opts[0];
    if (chosen) {
      this.selectedVariant.set(chosen);
      this.addVariant.emit(chosen);
    }
  }
}
