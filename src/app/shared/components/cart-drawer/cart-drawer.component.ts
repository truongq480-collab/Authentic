import {
  Component,
  ChangeDetectionStrategy,
  inject,
  DestroyRef,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationStart, Router, RouterLink } from '@angular/router';
import { filter } from 'rxjs';
import { CartService } from '../../../core/services/cart.service';
import { AuthService } from '../../../core/services/auth.service';
import { CurrencyVndPipe } from '../../pipes/currency-vnd.pipe';

/**
 * @component CartDrawerComponent
 * @description Ngăn kéo giỏ hàng trượt cạnh phải (Slide-Over Mini-Cart Drawer)
 * phong cách Parisian Atelier kèm thanh tiến độ Miễn Phí Giao Hàng chạy 60fps bằng GPU (scaleX).
 */
@Component({
  selector: 'app-cart-drawer',
  imports: [RouterLink, CurrencyVndPipe],
  templateUrl: './cart-drawer.component.html',
  styleUrl: './cart-drawer.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onEscape()',
  },
})
export class CartDrawerComponent {
  readonly cartService = inject(CartService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationStart),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => {
        if (this.cartService.isDrawerOpen()) {
          this.cartService.closeDrawer();
        }
      });
  }

  onEscape(): void {
    if (this.cartService.isDrawerOpen()) {
      this.cartService.closeDrawer();
    }
  }

  close(): void {
    this.cartService.closeDrawer();
  }

  updateQty(cartItemId: string, nextQty: number): void {
    this.cartService.updateQuantity(cartItemId, nextQty);
  }

  removeItem(cartItemId: string): void {
    this.cartService.removeItem(cartItemId);
  }

  proceedToCheckout(): void {
    this.cartService.closeDrawer();
    if (!this.authService.isLoggedIn()) {
      this.authService.openAuthModal('login');
      return;
    }
    this.router.navigate(['/cart/checkout']);
  }
}
