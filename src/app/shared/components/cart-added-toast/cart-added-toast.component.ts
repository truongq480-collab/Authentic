import {
  Component,
  ChangeDetectionStrategy,
  DestroyRef,
  PLATFORM_ID,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { CartService } from '../../../core/services/cart.service';
import { WishlistService } from '../../../core/services/wishlist.service';
import { CurrencyVndPipe } from '../../pipes/currency-vnd.pipe';

interface RichToastViewModel {
  kind: 'cart' | 'favorite';
  key: string;
  eyebrow: string;
  badgeIcon: string;
  isRemoved?: boolean;
  productName: string;
  metaPrimary: string;
  price: number;
  thumbnail: string;
  footerLabel: string;
  footerCount: number;
  linkText: string;
  linkCommands: string[];
  linkQueryParams?: Record<string, string>;
  closeAriaLabel: string;
}

/**
 * @component CartAddedToastComponent
 * @description Thẻ phản hồi Rich Card (Loại 1) chuẩn Parisian Atelier:
 * - Hiển thị khi thêm sản phẩm vào giỏ hàng trên Trang chủ (/), trang Sản phẩm (/products), Bộ quà tặng (/gifts) & Tài khoản (/profile).
 * - Hiển thị khi bấm nút yêu thích trên thẻ / trang chi tiết sản phẩm (ngoại trừ nút tim trên Header).
 * Chỉ animate thuộc tính GPU composite transform/opacity.
 */
@Component({
  selector: 'app-cart-added-toast',
  imports: [RouterLink, CurrencyVndPipe],
  templateUrl: './cart-added-toast.component.html',
  styleUrl: './cart-added-toast.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:scroll)': 'updateTopOffset()',
    '(window:resize)': 'updateTopOffset()',
  },
})
export class CartAddedToastComponent {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly cartService = inject(CartService);
  readonly wishlistService = inject(WishlistService);

  private readonly currentUrl = signal<string>(this.router.url);

  /** Vị trí top động bám sát mép dưới Header (tối thiểu 20px khi Header đã cuộn khuất) */
  readonly topOffsetPx = signal<number>(158);

  /** Bật Rich Card giỏ hàng trên Trang chủ (/), Sản phẩm (/products), Bộ quà tặng (/gifts) & Tài khoản (/profile) */
  private readonly isRichCartRoute = computed<boolean>(() => {
    const cleanPath = this.currentUrl().split('?')[0].split('#')[0];
    return (
      cleanPath === '' ||
      cleanPath === '/' ||
      cleanPath === '/products' ||
      cleanPath.startsWith('/products/') ||
      cleanPath === '/gifts' ||
      cleanPath.startsWith('/gifts/') ||
      cleanPath === '/profile' ||
      cleanPath.startsWith('/profile/')
    );
  });

  readonly activeToast = computed<RichToastViewModel | null>(() => {
    const cartNote = this.isRichCartRoute() ? this.cartService.lastAddedNotification() : null;
    const favNote = this.wishlistService.lastFavoriteNotification();

    if (!cartNote && !favNote) return null;

    const useFavorite =
      favNote !== null && (cartNote === null || favNote.timestamp >= cartNote.timestamp);

    if (useFavorite && favNote) {
      const isAdded = favNote.action === 'added';
      return {
        kind: 'favorite',
        key: `fav-${favNote.id}`,
        eyebrow: isAdded ? 'Đã thêm vào yêu thích' : 'Đã gỡ khỏi yêu thích',
        badgeIcon: isAdded ? 'favorite' : 'close',
        isRemoved: !isAdded,
        productName: favNote.productName,
        metaPrimary: favNote.brand,
        price: favNote.price,
        thumbnail: favNote.thumbnail,
        footerLabel: 'Yêu thích hiện có',
        footerCount: this.wishlistService.count(),
        linkText: 'Xem yêu thích',
        linkCommands: ['/profile'],
        linkQueryParams: { tab: 'wishlist' },
        closeAriaLabel: 'Đóng thông báo yêu thích',
      };
    }

    if (cartNote) {
      return {
        kind: 'cart',
        key: `cart-${cartNote.id}`,
        eyebrow: `Đã thêm vào giỏ (+${cartNote.quantity})`,
        badgeIcon: 'check',
        productName: cartNote.productName,
        metaPrimary: cartNote.variantLabel,
        price: cartNote.price,
        thumbnail: cartNote.thumbnail,
        footerLabel: 'Giỏ hàng hiện có',
        footerCount: this.cartService.itemCount(),
        linkText: 'Xem giỏ hàng',
        linkCommands: ['/cart'],
        closeAriaLabel: 'Đóng thông báo giỏ hàng',
      };
    }

    return null;
  });

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((event) => {
        this.currentUrl.set(event.urlAfterRedirects);
        this.updateTopOffset();
      });

    effect(() => {
      if (this.activeToast()) {
        this.updateTopOffset();
      }
    });

    afterNextRender(() => {
      this.updateTopOffset();
    });
  }

  /**
   * Tính động khoảng cách mép trên theo vị trí thực của Header:
   * - Đầu trang: bám ngay dưới Header (~158px), không bao giờ đè lên Header.
   * - Khi cuộn qua khỏi Header: neo gọn ở 20px, không hở khoảng trống phía trên.
   */
  updateTopOffset(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    const headerEl = document.querySelector<HTMLElement>('header.header');
    if (headerEl) {
      const bottom = Math.round(headerEl.getBoundingClientRect().bottom);
      this.topOffsetPx.set(Math.max(20, bottom + 10));
    } else {
      this.topOffsetPx.set(20);
    }
  }

  dismiss(): void {
    this.cartService.dismissAddedNotification();
    this.wishlistService.dismissFavoriteNotification();
  }
}
