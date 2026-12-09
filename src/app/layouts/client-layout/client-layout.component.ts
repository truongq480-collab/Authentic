import { Component, ChangeDetectionStrategy, inject, computed } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map, startWith } from 'rxjs';
import { HeaderComponent } from './header/header.component';
import { FooterComponent } from './footer/footer.component';
import { AuthModalComponent } from '../../shared/components/auth-modal/auth-modal.component';
import { CartDrawerComponent } from '../../shared/components/cart-drawer/cart-drawer.component';
import { FloatingQuickDockComponent } from '../../shared/components/floating-quick-dock/floating-quick-dock.component';
import { CartAddedToastComponent } from '../../shared/components/cart-added-toast/cart-added-toast.component';

@Component({
  selector: 'app-client-layout',
  imports: [
    RouterOutlet,
    HeaderComponent,
    FooterComponent,
    AuthModalComponent,
    CartDrawerComponent,
    FloatingQuickDockComponent,
    CartAddedToastComponent,
  ],
  templateUrl: './client-layout.component.html',
  styleUrl: './client-layout.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClientLayoutComponent {
  private readonly router = inject(Router);

  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
      startWith(this.router.url)
    ),
    { initialValue: this.router.url }
  );

  /** Ẩn footer trên trang Giỏ hàng chi tiết (/cart) */
  readonly showFooter = computed<boolean>(() => {
    const path = (this.currentUrl() || '').split('?')[0].split('#')[0].replace(/\/+$/, '');
    return path !== '/cart';
  });
}
