import { Component, ChangeDetectionStrategy, input, output, signal, computed, OnInit } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { RouterLink } from '@angular/router';
import { PerfumeVariant, Product } from '../../../core/models/product.model';
import { CurrencyVndPipe } from '../../pipes/currency-vnd.pipe';
import { PerfumeVolumePipe } from '../../pipes/perfume-volume.pipe';
import { ConcentrationPipe } from '../../pipes/concentration.pipe';
import { RatingStarsComponent } from '../rating-stars/rating-stars.component';

@Component({
  selector: 'app-product-card',
  imports: [
    RouterLink,
    CurrencyVndPipe,
    PerfumeVolumePipe,
    ConcentrationPipe,
    RatingStarsComponent,
    NgOptimizedImage,
  ],
  templateUrl: './product-card.component.html',
  styleUrl: './product-card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductCardComponent implements OnInit {
  /** Thông tin chai nước hoa */
  readonly product = input.required<Product>();

  /** Hiển thị các nút chọn dung tích chiết nhanh */
  readonly showQuickSelect = input<boolean>(true);

  /** Hiển thị đánh giá sao */
  readonly showRating = input<boolean>(true);

  /** Sự kiện khi người dùng nhấn xem chi tiết sản phẩm */
  readonly cardClick = output<Product>();

  /** Sự kiện khi người dùng thêm sản phẩm với biến thể cụ thể vào giỏ hàng */
  readonly addToCart = output<{ product: Product; variant: PerfumeVariant }>();

  /** Biến thể đang được chọn (Mặc định ưu tiên 10ml Signature hoặc biến thể đầu tiên) */
  readonly selectedVariantId = signal<string>('');

  readonly selectedVariant = computed<PerfumeVariant | undefined>(() => {
    const variants = this.product().variants;
    if (!variants || variants.length === 0) return undefined;

    const currentId = this.selectedVariantId();
    if (currentId) {
      const match = variants.find((v) => v.id === currentId);
      if (match) return match;
    }

    // Ưu tiên chọn 10ml Signature mặc định nếu có
    const decant10 = variants.find((v) => v.volumeMl === 10);
    return decant10 || variants[0];
  });

  ngOnInit(): void {
    const variants = this.product().variants;
    if (variants && variants.length > 0) {
      const decant10 = variants.find((v) => v.volumeMl === 10);
      this.selectedVariantId.set(decant10 ? decant10.id : variants[0].id);
    }
  }

  onSelectVariant(variant: PerfumeVariant, event: MouseEvent): void {
    event.stopPropagation();
    this.selectedVariantId.set(variant.id);
  }

  onAddToCart(event: MouseEvent): void {
    event.stopPropagation();
    const variant = this.selectedVariant();
    if (variant) {
      this.addToCart.emit({
        product: this.product(),
        variant,
      });
    }
  }

  onCardClick(): void {
    this.cardClick.emit(this.product());
  }
}
