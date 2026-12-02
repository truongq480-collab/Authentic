import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../../../core/services/cart.service';
import { CurrencyVndPipe } from '../../pipes/currency-vnd.pipe';

/**
 * @component CartAddedToastComponent
 * @description Thẻ phản hồi nhanh chuẩn Parisian Atelier xuất hiện ngay khi khách hàng thêm sản phẩm vào giỏ
 * (thay thế việc tự bật ngăn kéo giỏ hàng), chỉ animate thuộc tính GPU composite transform/opacity.
 */
@Component({
  selector: 'app-cart-added-toast',
  imports: [RouterLink, CurrencyVndPipe],
  templateUrl: './cart-added-toast.component.html',
  styleUrl: './cart-added-toast.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartAddedToastComponent {
  readonly cartService = inject(CartService);

  dismiss(): void {
    this.cartService.dismissAddedNotification();
  }
}
