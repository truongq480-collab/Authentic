import { Component, ChangeDetectionStrategy, signal, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { NgOptimizedImage } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CartService } from '../../../core/services/cart.service';
import { AuthService } from '../../../core/services/auth.service';
import { WishlistService } from '../../../core/services/wishlist.service';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';

/**
 * HeaderComponent handles the global Haute Parfumerie luxury navigation bar,
 * quick search, VIP user drawer, and shortcuts to POS and Decant Admin.
 */
@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive, FormsModule, CurrencyVndPipe, NgOptimizedImage],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeaderComponent {
  private readonly router = inject(Router);
  private readonly cartService = inject(CartService);
  private readonly wishlistService = inject(WishlistService);
  readonly authService = inject(AuthService);

  readonly isMobileMenuOpen = signal<boolean>(false);
  readonly isUserMenuOpen = signal<boolean>(false);
  readonly searchQuery = signal<string>('');

  // Đồng bộ trạng thái đăng nhập từ AuthService
  readonly isLoggedIn = this.authService.isLoggedIn;
  readonly currentUser = this.authService.currentUser;

  readonly cartCount = this.cartService.itemCount;
  readonly cartTotal = this.cartService.subtotal;
  readonly wishlistCount = this.wishlistService.count;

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
    if (q) {
      this.router.navigate(['/products'], { queryParams: { q } });
    } else {
      this.router.navigate(['/products']);
    }
  }
}
