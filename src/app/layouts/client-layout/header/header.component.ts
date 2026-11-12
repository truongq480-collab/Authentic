import { Component, ChangeDetectionStrategy, signal, computed, inject, ElementRef } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { NgOptimizedImage } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CartService } from '../../../core/services/cart.service';
import { AuthService } from '../../../core/services/auth.service';
import { WishlistService } from '../../../core/services/wishlist.service';
import { ApiService } from '../../../core/services/api.service';
import { Product } from '../../../core/models/product.model';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';

/**
 * HeaderComponent handles the global Haute Parfumerie luxury navigation bar,
 * quick live search dropdown, VIP user drawer, and shortcuts to POS and Decant Admin.
 */
@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive, FormsModule, CurrencyVndPipe, NgOptimizedImage],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'closeSearchDropdown()',
  },
})
export class HeaderComponent {
  private readonly router = inject(Router);
  private readonly cartService = inject(CartService);
  private readonly wishlistService = inject(WishlistService);
  private readonly apiService = inject(ApiService);
  private readonly elementRef = inject(ElementRef);
  readonly authService = inject(AuthService);

  readonly isMobileMenuOpen = signal<boolean>(false);
  readonly isUserMenuOpen = signal<boolean>(false);
  readonly searchQuery = signal<string>('');
  readonly isSearchOpen = signal<boolean>(false);

  // Danh mục sản phẩm đồng bộ từ ApiService (MongoDB)
  readonly allProducts = this.apiService.products;

  // Danh sách sản phẩm gợi ý tức thì khi gõ ký tự (tối đa 5 sản phẩm)
  readonly searchResults = computed<Product[]>(() => {
    const q = this.searchQuery().trim().toLowerCase();
    if (!q) return [];
    return this.allProducts()
      .filter((p) => {
        const nameMatch = p.name?.toLowerCase().includes(q);
        const brandMatch = p.brand?.toLowerCase().includes(q);
        const scentMatch =
          p.scentNotes?.top?.some((n) => n.toLowerCase().includes(q)) ||
          p.scentNotes?.middle?.some((n) => n.toLowerCase().includes(q)) ||
          p.scentNotes?.base?.some((n) => n.toLowerCase().includes(q));
        return nameMatch || brandMatch || scentMatch;
      })
      .slice(0, 5);
  });

  // Tổng số lượng kết quả khớp trong catalog
  readonly totalMatches = computed<number>(() => {
    const q = this.searchQuery().trim().toLowerCase();
    if (!q) return 0;
    return this.allProducts().filter((p) => {
      const nameMatch = p.name?.toLowerCase().includes(q);
      const brandMatch = p.brand?.toLowerCase().includes(q);
      const scentMatch =
        p.scentNotes?.top?.some((n) => n.toLowerCase().includes(q)) ||
        p.scentNotes?.middle?.some((n) => n.toLowerCase().includes(q)) ||
        p.scentNotes?.base?.some((n) => n.toLowerCase().includes(q));
      return nameMatch || brandMatch || scentMatch;
    }).length;
  });

  // Hiển thị dropdown khi có ký tự tìm kiếm và cờ isSearchOpen bật
  readonly showDropdown = computed<boolean>(() => {
    return this.isSearchOpen() && this.searchQuery().trim().length > 0;
  });

  // Đồng bộ trạng thái đăng nhập từ AuthService
  readonly isLoggedIn = this.authService.isLoggedIn;
  readonly currentUser = this.authService.currentUser;

  readonly cartCount = this.cartService.itemCount;
  readonly cartTotal = this.cartService.subtotal;
  readonly wishlistCount = this.wishlistService.count;

  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    const searchContainer = this.elementRef.nativeElement.querySelector('.header__search');
    if (searchContainer && !searchContainer.contains(target)) {
      this.closeSearchDropdown();
    }
  }

  onSearchInput(): void {
    if (this.searchQuery().trim().length > 0) {
      this.isSearchOpen.set(true);
    } else {
      this.isSearchOpen.set(false);
    }
  }

  onSearchFocus(): void {
    if (this.searchQuery().trim().length > 0) {
      this.isSearchOpen.set(true);
    }
  }

  closeSearchDropdown(): void {
    this.isSearchOpen.set(false);
  }

  selectProduct(product: Product): void {
    this.closeSearchDropdown();
    this.searchQuery.set('');
    this.router.navigate(['/products', product.id]);
  }

  getMinPrice(p: Product): number {
    if (Array.isArray(p.variants) && p.variants.length > 0) {
      const validPrices = p.variants
        .map((v) => v.price)
        .filter((pr) => typeof pr === 'number' && pr > 0);
      if (validPrices.length > 0) return Math.min(...validPrices);
    }
    return p.fullboxPrice || 0;
  }

  toggleMobileMenu(): void {
    this.isMobileMenuOpen.update((open) => !open);
  }

  closeMobileMenu(): void {
    this.isMobileMenuOpen.set(false);
  }

  toggleUserMenu(): void {
    this.isUserMenuOpen.update((open) => !open);
  }

  openLogin(event?: MouseEvent): void {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    this.isUserMenuOpen.set(false);
    this.authService.openLogin();
  }

  openRegister(event?: MouseEvent): void {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    this.isUserMenuOpen.set(false);
    this.authService.openRegister();
  }

  logout(event?: MouseEvent): void {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    this.isUserMenuOpen.set(false);
    this.authService.logout();
  }

  onSearch(): void {
    const q = this.searchQuery().trim();
    this.closeSearchDropdown();
    if (q) {
      this.router.navigate(['/products'], { queryParams: { q } });
    } else {
      this.router.navigate(['/products']);
    }
  }
}
