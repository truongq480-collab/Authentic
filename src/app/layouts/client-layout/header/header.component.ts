import { Component, ChangeDetectionStrategy, signal, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CartService } from '../../../core/services/cart.service';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';

/**
 * HeaderComponent handles the global Haute Parfumerie luxury navigation bar,
 * quick search, VIP user drawer, and shortcuts to POS and Decant Admin.
 */
@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive, FormsModule, CurrencyVndPipe],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeaderComponent {
  private readonly router = inject(Router);
  private readonly cartService = inject(CartService);

  readonly isMobileMenuOpen = signal<boolean>(false);
  readonly isUserMenuOpen = signal<boolean>(false);
  readonly searchQuery = signal<string>('');

  // Hỗ trợ chuyển đổi trạng thái Khách VIP (Logged-in) và Khách vãng lai (Guest)
  readonly isLoggedIn = signal<boolean>(true);

  readonly cartCount = this.cartService.itemCount;
  readonly cartTotal = this.cartService.subtotal;

  toggleMobileMenu(): void {
    this.isMobileMenuOpen.update((open) => !open);
  }

  closeMobileMenu(): void {
    this.isMobileMenuOpen.set(false);
  }

  toggleUserMenu(): void {
    this.isUserMenuOpen.update((open) => !open);
  }

  toggleAuthState(event?: MouseEvent): void {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    this.isLoggedIn.update((auth) => !auth);
    this.isUserMenuOpen.set(false);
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
