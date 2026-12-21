import {
  Component,
  ChangeDetectionStrategy,
  PLATFORM_ID,
  DestroyRef,
  inject,
  signal,
  computed,
  afterNextRender,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { NavigationEnd, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { CartService } from '../../../core/services/cart.service';
import { AuthService } from '../../../core/services/auth.service';

/**
 * @component FloatingQuickDockComponent
 * @description Cụm 2 nút nổi ở góc dưới bên phải (Giỏ hàng nhanh & Trở về đầu trang).
 * Chỉ xuất hiện chính xác khi người dùng cuộn xuống làm khuất nút Giỏ hàng trên Header
 * (quan sát trực tiếp `.header__cart-link` qua IntersectionObserver, 0 magic number).
 */
@Component({
  selector: 'app-floating-quick-dock',
  templateUrl: './floating-quick-dock.component.html',
  styleUrl: './floating-quick-dock.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:scroll)': 'checkHeaderCartVisibility()',
    '(window:resize)': 'checkHeaderCartVisibility()',
  },
})
export class FloatingQuickDockComponent {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  readonly cartService = inject(CartService);
  private readonly authService = inject(AuthService);

  private readonly isHeaderCartHidden = signal<boolean>(false);
  private readonly currentUrl = signal<string>(this.router.url);

  /**
   * Nút giỏ hàng nổi ở góc màn hình hiển thị ở Trang chủ (/), trang Sản phẩm (/products)
   * và trang Bộ quà tặng (/gifts).
   */
  readonly showCartButton = computed<boolean>(() => {
    const cleanPath = this.currentUrl().split('?')[0].split('#')[0];
    return (
      cleanPath === '' ||
      cleanPath === '/' ||
      cleanPath === '/products' ||
      cleanPath.startsWith('/products/') ||
      cleanPath === '/gifts' ||
      cleanPath.startsWith('/gifts/')
    );
  });

  readonly isVisible = computed<boolean>(() => {
    return (
      this.isHeaderCartHidden() &&
      !this.cartService.isDrawerOpen() &&
      !this.authService.isModalOpen()
    );
  });

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((event) => {
        this.currentUrl.set(event.urlAfterRedirects);
        this.checkHeaderCartVisibility();
      });

    afterNextRender(() => {
      if (!isPlatformBrowser(this.platformId)) return;

      this.checkHeaderCartVisibility();

      const headerCartEl = document.querySelector<HTMLElement>('.header__cart-link');
      if (headerCartEl && typeof IntersectionObserver !== 'undefined') {
        const observer = new IntersectionObserver(
          (entries) => {
            const entry = entries[0];
            if (!entry) return;
            // Hiện cụm nút nổi đúng lúc nút Giỏ hàng trên Header khuất khỏi mép trên màn hình
            this.isHeaderCartHidden.set(
              !entry.isIntersecting && entry.boundingClientRect.bottom <= 0
            );
          },
          { threshold: 0 }
        );

        observer.observe(headerCartEl);
        this.destroyRef.onDestroy(() => observer.disconnect());
      }
    });
  }

  checkHeaderCartVisibility(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    const headerCartEl = document.querySelector<HTMLElement>('.header__cart-link');
    if (headerCartEl) {
      const rect = headerCartEl.getBoundingClientRect();
      this.isHeaderCartHidden.set(rect.bottom <= 0);
    } else {
      this.isHeaderCartHidden.set(window.scrollY > 120);
    }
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
