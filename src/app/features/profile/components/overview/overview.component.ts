/**
 * @file overview.component.ts
 * @description Component Tổng Quan Tài Khoản Thượng Khách (Salon Privé Overview).
 * Hiển thị các chỉ số nhanh, đơn hàng đang hoạt động và hồ sơ cá nhân.
 */

import { Component, ChangeDetectionStrategy, input, output, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { UserProfile } from '../../../../core/services/auth.service';
import { Order, normalizeOrderStatus, isOrderFullyCompleted } from '../../../../core/models/order.model';
import { WishlistItem, ActiveDevice, ProfileTab } from '../../models/profile.model';
import { CurrencyVndPipe } from '../../../../shared/pipes/currency-vnd.pipe';
import { PerfumeVolumePipe } from '../../../../shared/pipes/perfume-volume.pipe';
import { ApiService } from '../../../../core/services/api.service';
import { PerfumeVariant, Product } from '../../../../core/models/product.model';
import { ProductCardComponent } from '../../../../shared/components/product-card/product-card.component';

@Component({
  selector: 'app-profile-overview',
  imports: [CommonModule, RouterLink, ReactiveFormsModule, CurrencyVndPipe, PerfumeVolumePipe, ProductCardComponent],
  templateUrl: './overview.component.html',
  styleUrl: './overview.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OverviewComponent {
  private readonly apiService = inject(ApiService);
  private readonly router = inject(Router);

  readonly currentUser = input<UserProfile | null>(null);
  readonly activeOrder = input<Order | null>(null);
  readonly userOrders = input<Order[]>([]);
  readonly wishlistItems = input<WishlistItem[]>([]);
  readonly devices = input<ActiveDevice[]>([]);
  readonly profileForm = input.required<FormGroup>();

  readonly setTab = output<ProfileTab>();
  readonly saveProfile = output<void>();
  readonly requestPasswordChange = output<void>();
  readonly logoutOtherDevices = output<void>();
  readonly removeFromWishlist = output<string>();
  readonly addToCartFromWishlist = output<WishlistItem | { item: WishlistItem; volumeMl?: number }>();
  readonly copyCode = output<{ code: string; label: string }>();

  /** Map WishlistItem sang Product chuẩn để render đồng bộ qua <app-product-card> */
  readonly wishlistProductCards = computed<Array<{ item: WishlistItem; product: Product }>>(() => {
    const products = this.apiService.products();
    return this.wishlistItems().map((item) => {
      const targetId = item.perfumeId || item.id;
      const matched =
        products.find((p) => p.id === targetId || p.slug === targetId) ||
        products.find((p) => p.name.trim().toLowerCase() === item.name.trim().toLowerCase());

      if (matched) {
        return { item, product: matched };
      }

      const fallbackProduct: Product = {
        id: targetId,
        name: item.name,
        brand: item.brand,
        concentration: 'EDP',
        gender: 'UNISEX',
        origin: 'France',
        scentFamily: [],
        scentNotes: { top: [], middle: [], base: [] },
        description: item.subtitle || '',
        thumbnail: item.image,
        images: item.image ? [item.image] : [],
        originalVolumeMl: 100,
        fullboxPrice: item.fullboxPrice || item.decantPrice || 0,
        variants: [
          {
            id: `${targetId}-10ml`,
            sku: `${targetId}-10ML`,
            barcode: '',
            label: 'Chiết 10ml',
            volumeMl: 10,
            isDecant: true,
            costPrice: 0,
            multiplier: 1,
            accessoryCost: 0,
            price: item.decantPrice || 0,
            stock: 10,
            isAvailable: true,
          },
          ...(item.fullboxPrice
            ? [
                {
                  id: `${targetId}-100ml`,
                  sku: `${targetId}-100ML`,
                  barcode: '',
                  label: 'Fullbox 100ml',
                  volumeMl: 100,
                  isDecant: false,
                  costPrice: 0,
                  multiplier: 1,
                  accessoryCost: 0,
                  price: item.fullboxPrice,
                  stock: 5,
                  isAvailable: true,
                },
              ]
            : []),
        ],
        rating: 5,
        reviewCount: 0,
        isFeatured: false,
        isActive: true,
      };

      return { item, product: fallbackProduct };
    });
  });

  onWishlistCardClick(product: Product): void {
    this.router.navigate(['/products', product.id]);
  }

  onQuickAddVariant(item: WishlistItem, variant: PerfumeVariant): void {
    this.addToCartFromWishlist.emit({
      item,
      volumeMl: variant.volumeMl,
    });
  }

  getItemImage(productId: string): string {
    const prod = this.apiService.products().find((p) => p.id === productId);
    return (
      prod?.thumbnail ||
      prod?.images?.[0] ||
      '/images/localized/asset-b562bb8162.jpg'
    );
  }

  onSelectTab(tab: ProfileTab): void {
    this.setTab.emit(tab);
  }

  onSaveProfile(): void {
    this.saveProfile.emit();
  }

  onRequestPasswordChange(): void {
    this.requestPasswordChange.emit();
  }

  onLogoutOtherDevices(): void {
    this.logoutOtherDevices.emit();
  }

  onRemoveFromWishlist(id: string): void {
    this.removeFromWishlist.emit(id);
  }

  onAddToCart(item: WishlistItem): void {
    this.addToCartFromWishlist.emit(item);
  }

  onCopyCode(code: string, label: string): void {
    this.copyCode.emit({ code, label });
  }

  readonly normalizedActiveStatus = computed(() => {
    const order = this.activeOrder();
    return order ? normalizeOrderStatus(order.status) : null;
  });

  /** Chỉ tính là Hoàn tất khi đồng thời đã giao thành công (COMPLETED) VÀ đã nhận đủ tiền (PAID) */
  readonly isActiveOrderCompleted = computed<boolean>(() => isOrderFullyCompleted(this.activeOrder()));

  /**
   * Kiểm tra bước trong Stepper 5 bước đã hoàn tất hay chưa dựa theo trạng thái đơn hàng & thanh toán thực tế
   */
  isStepCompleted(stepNum: number): boolean {
    const status = this.normalizedActiveStatus();
    if (!status || status === 'CANCELLED') return false;
    if (this.isActiveOrderCompleted()) return true;
    if (status === 'COMPLETED') return stepNum <= 3; // Đã giao nhưng chưa nhận tiền -> Bước 4 đang chờ chốt tiền
    if (status === 'SHIPPING') return stepNum <= 2;
    if (status === 'CONFIRMED') return stepNum <= 1;
    return false;
  }

  /**
   * Kiểm tra bước trong Stepper 5 bước đang chạy (active) hay chưa
   */
  isStepActive(stepNum: number): boolean {
    const status = this.normalizedActiveStatus();
    if (!status || status === 'CANCELLED' || this.isActiveOrderCompleted()) return false;
    if (status === 'COMPLETED') return stepNum === 4;
    if (status === 'SHIPPING') return stepNum === 3;
    if (status === 'CONFIRMED') return stepNum === 2;
    return stepNum === 1;
  }
}
