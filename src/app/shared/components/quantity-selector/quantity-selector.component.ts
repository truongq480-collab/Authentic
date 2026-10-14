import { Component, ChangeDetectionStrategy, input, output } from '@angular/core';

@Component({
  selector: 'app-quantity-selector',
  templateUrl: './quantity-selector.component.html',
  styleUrl: './quantity-selector.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuantitySelectorComponent {
  /** Số lượng hiện tại */
  readonly quantity = input<number>(1);

  /** Giá trị nhỏ nhất cho phép */
  readonly min = input<number>(1);

  /** Giá trị lớn nhất cho phép */
  readonly max = input<number>(99);

  /** Bước nhảy */
  readonly step = input<number>(1);

  /** Trạng thái vô hiệu hóa */
  readonly disabled = input<boolean>(false);

  /** Kích thước hiển thị: 'sm' | 'md' | 'lg' */
  readonly size = input<'sm' | 'md' | 'lg'>('md');

  /** Sự kiện phát ra khi số lượng thay đổi */
  readonly quantityChange = output<number>();

  decrease(): void {
    if (this.disabled()) return;
    const nextVal = Math.max(this.min(), this.quantity() - this.step());
    if (nextVal !== this.quantity()) {
      this.quantityChange.emit(nextVal);
    }
  }

  increase(): void {
    if (this.disabled()) return;
    const nextVal = Math.min(this.max(), this.quantity() + this.step());
    if (nextVal !== this.quantity()) {
      this.quantityChange.emit(nextVal);
    }
  }

  onInputChange(event: Event): void {
    if (this.disabled()) return;
    const target = event.target as HTMLInputElement;
    let parsed = parseInt(target.value, 10);

    if (isNaN(parsed)) {
      parsed = this.min();
    } else {
      parsed = Math.max(this.min(), Math.min(this.max(), parsed));
    }

    target.value = parsed.toString();
    if (parsed !== this.quantity()) {
      this.quantityChange.emit(parsed);
    }
  }
}
