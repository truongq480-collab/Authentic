import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterOutlet } from '@angular/router';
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
export class ClientLayoutComponent { }
