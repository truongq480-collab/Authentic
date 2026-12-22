// [FLOW-02] Khám phá & Sản phẩm — Thẻ sản phẩm dùng chung toàn Storefront + khay Quick-Add
import { Component, ChangeDetectionStrategy, input, output, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PerfumeVariant, Product } from '../../../core/models/product.model';
import { CurrencyVndPipe } from '../../pipes/currency-vnd.pipe';
import { QuickAddTrayComponent } from '../quick-add-tray/quick-add-tray.component';

/**
 * Thẻ sản phẩm dùng chung toàn bộ Storefront (Trang chủ, Bộ sưu tập, Yêu thích, Sản phẩm tương tự).
 * Nhận trực tiếp model `Product` gốc từ MongoDB để đảm bảo 100% đồng nhất dữ liệu và giao diện.
 */
@Component({
  selector: 'app-product-card',
  imports: [RouterLink, CurrencyVndPipe, QuickAddTrayComponent],
  templateUrl: './product-card.component.html',
  styleUrl: './product-card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductCardComponent {
  /** Dữ liệu sản phẩm gốc (ERD Bảng 2.3 product + 2.4 product_image + 2.5 volume) */
  readonly product = input.required<Product>();

  /** Nhãn phụ góc trên trái (VD: 'Mới Về', 'Chiết Xi-Lanh') */
  readonly badgeText = input<string>('');

  /** Trạng thái đã yêu thích */
  readonly isFavorite = input<boolean>(false);

  /** Hiển thị nút tim yêu thích */
  readonly showFavorite = input<boolean>(true);

  /** Hiển thị nhãn lượt mua thực tế ngay dưới nút tim */
  readonly showSoldCount = input<boolean>(false);

  /** Tooltip tùy chỉnh cho nút tim (VD: 'Xóa khỏi danh sách yêu thích') */
  readonly favoriteTitle = input<string>('');

  /** Sự kiện khi bấm vào thẻ sản phẩm */
  readonly cardClick = output<Product>();

  /** Sự kiện khi chọn nhanh dung tích từ khay Quick-Add */
  readonly addToCart = output<{ product: Product; variant: PerfumeVariant }>();

  /** Sự kiện khi bấm nút tim yêu thích */
  readonly favoriteToggle = output<Product>();

  readonly primaryImage = computed<string>(() => {
    const p = this.product();
    return p.thumbnail || p.images?.[0] || p.productImages?.[0]?.link || '';
  });

  readonly secondaryImage = computed<string | null>(() => {
    const p = this.product();
    const primary = this.primaryImage();
    const candidates = [
      ...(p.images || []),
      ...(p.productImages || []).map((img) => img.link),
    ].filter((url) => !!url && url !== primary);
    return candidates[0] ?? null;
  });

  readonly primaryBadge = computed<string>(() => this.product().concentration || 'EDP');

  readonly soldCount = computed<number>(() => Math.max(0, Number(this.product().soldCount) || 0));

  readonly activeVariants = computed<PerfumeVariant[]>(() =>
    (this.product().variants || []).filter((v) => v.isActive !== false)
  );

  readonly minPrice = computed<number>(() => {
    const prices = this.activeVariants()
      .map((v) => Number(v.price))
      .filter((price) => price > 0);
    return prices.length > 0 ? Math.min(...prices) : Number(this.product().fullboxPrice) || 0;
  });

  readonly maxPrice = computed<number>(() => {
    const prices = this.activeVariants()
      .map((v) => Number(v.price))
      .filter((price) => price > 0);
    return prices.length > 0 ? Math.max(...prices) : Number(this.product().fullboxPrice) || 0;
  });

  readonly favoriteAriaLabel = computed<string>(() => {
    const custom = this.favoriteTitle().trim();
    if (custom) return custom;
    const name = this.product().name;
    return this.isFavorite()
      ? `Xóa ${name} khỏi danh sách yêu thích`
      : `Thêm ${name} vào danh sách yêu thích`;
  });

  onCardClick(): void {
    this.cardClick.emit(this.product());
  }

  onFavoriteClick(event: MouseEvent): void {
    event.stopPropagation();
    this.favoriteToggle.emit(this.product());
  }

  onQuickAdd(variant: PerfumeVariant): void {
    this.addToCart.emit({ product: this.product(), variant });
  }
}
