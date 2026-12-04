import {
  Component,
  ChangeDetectionStrategy,
  computed,
  inject,
  DestroyRef,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationStart, Router, RouterLink } from '@angular/router';
import { filter } from 'rxjs';
import { CartService } from '../../../core/services/cart.service';
import { AuthService } from '../../../core/services/auth.service';
import { ApiService } from '../../../core/services/api.service';
import { CartItem } from '../../../core/models/cart.model';
import { PerfumeVariant } from '../../../core/models/product.model';
import { CurrencyVndPipe } from '../../pipes/currency-vnd.pipe';

/**
 * @component CartDrawerComponent
 * @description Ngăn kéo giỏ hàng nhanh trượt cạnh phải (Slide-Over Mini-Cart Drawer)
 * phong cách Parisian Atelier, đồng bộ 100% dữ liệu thật & cơ chế tích chọn thanh toán với /cart và /checkout.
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
  private readonly apiService = inject(ApiService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly items = this.cartService.items;
  readonly selectedItems = this.cartService.selectedItems;
  readonly isAllSelected = this.cartService.isAllSelected;
  readonly isPartiallySelected = this.cartService.isPartiallySelected;
  readonly selectedSubtotal = this.cartService.selectedSubtotal;
  readonly appliedVoucher = this.cartService.appliedVoucher;
  readonly selectedVoucherDiscount = this.cartService.selectedVoucherDiscount;

  /** Tổng thanh toán thực tế của nhóm sản phẩm đang chọn (chỉ tính hàng + voucher thật) */
  readonly drawerPayableTotal = computed<number>(() => {
    return Math.max(0, this.selectedSubtotal() - this.selectedVoucherDiscount());
  });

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

  isItemSelected(cartItemId: string): boolean {
    return this.cartService.isItemSelected(cartItemId);
  }

  toggleItemSelection(cartItemId: string): void {
    this.cartService.toggleItemSelection(cartItemId);
  }

  toggleSelectAll(): void {
    this.cartService.toggleSelectAll();
  }

  removeSelectedOrAll(): void {
    const selected = this.selectedItems();
    if (selected.length === 0) return;

    if (this.isAllSelected()) {
      if (confirm('Quý khách có chắc chắn muốn xóa toàn bộ sản phẩm trong giỏ hàng?')) {
        this.cartService.clearCart();
      }
      return;
    }

    for (const item of selected) {
      this.cartService.removeItem(item.cartItemId);
    }
  }

  getProductVariants(item: CartItem): PerfumeVariant[] {
    const liveProduct = this.apiService.products().find((p) => p.id === item.product.id);
    const list = liveProduct?.variants?.length ? liveProduct.variants : item.product.variants || [];
    const active = list.filter((v) => v.isAvailable !== false);
    return active.length > 0 ? active : list;
  }

  isVariantSelected(item: CartItem, variant: PerfumeVariant): boolean {
    const selected = item.selectedVariant;
    if (!selected) return false;
    if (selected.id === variant.id) return true;
    return (
      selected.volumeMl === variant.volumeMl &&
      Boolean(selected.isDecant !== false) === Boolean(variant.isDecant !== false)
    );
  }

  getVariantButtonLabel(item: CartItem, variant: PerfumeVariant): string {
    if (item.product.categoryId === 'CAT-COFFRET' && variant.label) {
      return variant.label;
    }
    if (variant.volumeMl > 0) {
      return `${variant.volumeMl}ml`;
    }
    return variant.label || 'Tiêu chuẩn';
  }

  selectVariant(item: CartItem, variant: PerfumeVariant): void {
    if (this.isVariantSelected(item, variant)) return;
    if (variant.stock !== undefined && variant.stock <= 0) return;
    this.cartService.changeItemVariant(item.cartItemId, variant);
  }

  updateQty(cartItemId: string, nextQty: number): void {
    this.cartService.updateQuantity(cartItemId, nextQty);
  }

  removeItem(cartItemId: string): void {
    this.cartService.removeItem(cartItemId);
  }

  proceedToCheckout(): void {
    if (this.selectedItems().length === 0) return;
    this.cartService.closeDrawer();
    if (!this.authService.isLoggedIn()) {
      this.authService.openModal('login');
      return;
    }
    this.router.navigate(['/checkout']);
  }
}
