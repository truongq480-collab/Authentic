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

  /** Chuẩn hóa danh sách tối đa 4 dung tích chiết: 2, 5, 10, 20ml */
  readonly decantOptions = computed<PerfumeVariant[]>(() => {
    const all = this.variants() || [];
    const targetVolumes = [2, 5, 10, 20];
    const decants = all.filter((v) => v.isDecant);
    const ordered = targetVolumes
      .map((ml) => decants.find((v) => v.volumeMl === ml))
      .filter((v): v is PerfumeVariant => Boolean(v));

    if (ordered.length > 0) return ordered;
    return all.slice(0, 4);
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
    if (this.isDesktopPointer()) {
      // Desktop: nhấp trực tiếp là thêm luôn vào giỏ hàng
      this.addVariant.emit(variant);
    } else {
      // Mobile: chạm để ghim chọn & xem giá trước khi bấm cột Giỏ hàng
      this.selectedVariant.set(variant);
    }
  }

  onCartColumnClick(event: MouseEvent): void {
    event.stopPropagation();
    // Trên Desktop: icon giỏ hàng chỉ hiển thị trực quan, không kích hoạt hành động
    if (this.isDesktopPointer()) {
      return;
    }

    const opts = this.decantOptions();
    const chosen = this.selectedVariant() ?? opts[0];
    if (chosen) {
      this.addVariant.emit(chosen);
    }
  }
}
