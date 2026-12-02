import {
  Component,
  ChangeDetectionStrategy,
  PLATFORM_ID,
  inject,
  signal,
  computed,
  afterNextRender,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CartService } from '../../../core/services/cart.service';
import { AuthService } from '../../../core/services/auth.service';

/**
 * @component FloatingQuickDockComponent
 * @description Cụm 2 nút nổi ở góc dưới bên phải (Giỏ hàng nhanh & Trở về đầu trang)
 * chỉ hiển thị mượt 60fps khi người dùng cuộn xuống quá 320px và tự ẩn khi Mini-Cart/Modal đang mở.
 */
@Component({
  selector: 'app-floating-quick-dock',
  templateUrl: './floating-quick-dock.component.html',
  styleUrl: './floating-quick-dock.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:scroll)': 'onWindowScroll()',
  },
})
export class FloatingQuickDockComponent {
  private readonly platformId = inject(PLATFORM_ID);
  readonly cartService = inject(CartService);
  private readonly authService = inject(AuthService);

  private readonly isScrolledPastThreshold = signal<boolean>(false);

  readonly isVisible = computed<boolean>(() => {
    return (
      this.isScrolledPastThreshold() &&
      !this.cartService.isDrawerOpen() &&
      !this.authService.isModalOpen()
    );
  });

  constructor() {
    afterNextRender(() => {
      this.onWindowScroll();
    });
  }

  onWindowScroll(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.isScrolledPastThreshold.set(window.scrollY > 320);
  }

  openCart(): void {
    this.cartService.openDrawer();
  }

  scrollToTop(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    const prefersReduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    window.scrollTo({
      top: 0,
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
  }
}
