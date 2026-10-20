import { Component, ChangeDetectionStrategy, inject, signal, computed } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { NgOptimizedImage } from '@angular/common';
import { CurrencyVndPipe } from '../../shared/pipes/currency-vnd.pipe';
import { CartService } from '../../core/services/cart.service';
import { ApiService } from '../../core/services/api.service';
import {
  BestsellerProduct,
  CategorySpotlight,
  AtelierCraftPerk,
  BrandShowcaseItem,
  CustomerStory,
  AtelierLogEntry,
  SommelierStep,
  HOME_CRAFT_PERKS,
  HOME_CATEGORIES,
  HOME_BESTSELLERS,
  HOME_BRANDS,
  HOME_CUSTOMER_STORIES,
  TODAY_ATELIER_LOG,
  SOMMELIER_CONVERSATION_STEPS,
} from './models/home.model';

@Component({
  selector: 'app-home',
  imports: [RouterLink, FormsModule, CurrencyVndPipe, NgOptimizedImage],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent {
  private readonly router = inject(Router);
  private readonly cartService = inject(CartService);
  private readonly apiService = inject(ApiService);

  /** URL ảnh Hero Baccarat 540 chính */
  readonly heroMainImage =
    'https://lh3.googleusercontent.com/aida-public/AB6AXuAK3PHaVZSgiBvOtlapoxL_N_0rBcnwUuegIR0ezqRlL43eZJxeJ85rjaGqfy_VAPKOCo6DhSjY6sbp0d9T13AuYCH_iv3zJQwo-iEqJYNmNuZzgOddn_i1X5fiijrsHIC7QOVhLF7ANObzC5klTpihVoQD1kI44B54ffgdo0FztHCIh9dpno5YyeZLn-6EphZGR5I2x0xnTSxe7s0p4SUNoq6puWjGmnkagkA5rBi7VPSvugSe1py4jg';

  /** URL ảnh Hero ống chiết nghệ nhân */
  readonly heroAccentImage =
    'https://lh3.googleusercontent.com/aida-public/AB6AXuAwWnIcgA6qakBOK2_Fy9ESRyU3sKVdnwbqfIdmPYiywqHoufgBsUTCHmBJ-f-uvhEmK1Vka8vcaX5QlrSZtcrklduPx9rB2JKqX0Id3SJ9yoRNln-FVxPdNCyTfCEPc-HtzKdqVZr9bK4jiQf5TVLV84ZK8hMtb82vpb4z0bxHtneXd-KMtaYExq6dBrqvlFlanI0Tz9_8rUzzDqVT84mxEnoZYTiOU0mV4QdVJPbgPfeUiq4fhy0reQ';

  // Dữ liệu tĩnh từ models
  readonly craftPerks: AtelierCraftPerk[] = HOME_CRAFT_PERKS;
  readonly categories: CategorySpotlight[] = HOME_CATEGORIES;
  readonly bestsellersList = signal<BestsellerProduct[]>(HOME_BESTSELLERS);
  readonly brandsList: BrandShowcaseItem[] = HOME_BRANDS;
  readonly atelierLog: AtelierLogEntry = TODAY_ATELIER_LOG;
  readonly customerStories: CustomerStory[] = HOME_CUSTOMER_STORIES;
  readonly sommelierSteps: SommelierStep[] = SOMMELIER_CONVERSATION_STEPS;

  // Trạng thái bộ lọc nhóm hương Bestsellers
  readonly activeFilter = signal<'all' | 'woody' | 'amber' | 'fresh'>('all');

  // Trạng thái danh sách yêu thích
  readonly favorites = signal<Set<string>>(new Set());

  // Trạng thái đăng ký voucher VIP
  readonly emailInput = signal<string>('');
  readonly isVoucherSubscribed = signal<boolean>(false);

  // Toast thông báo thêm giỏ hàng
  readonly toastMessage = signal<string | null>(null);

  // Danh sách sản phẩm bán chạy theo filter
  readonly filteredBestsellers = computed<BestsellerProduct[]>(() => {
    const list = this.bestsellersList();
    const filter = this.activeFilter();
    if (filter === 'all') return list;
    return list.filter((item) => item.scentFamily === filter);
  });

  setFilter(filter: 'all' | 'woody' | 'amber' | 'fresh'): void {
    this.activeFilter.set(filter);
  }

  toggleFavorite(productId: string, event: MouseEvent): void {
    event.stopPropagation();
    this.favorites.update((set) => {
      const next = new Set(set);
      if (next.has(productId)) {
        next.delete(productId);
      } else {
        next.add(productId);
      }
      return next;
    });
  }

  isFavorite(productId: string): boolean {
    return this.favorites().has(productId);
  }

  /**
   * Thêm sản phẩm bán chạy vào giỏ hàng với dung tích tương ứng (Chiết 10ml hoặc Fullbox)
   */
  onAddToCart(item: BestsellerProduct, type: 'decant' | 'fullbox', event: MouseEvent): void {
    event.stopPropagation();

    // Tìm sản phẩm tương ứng trong catalog của ApiService nếu có
    const allProducts = this.apiService.products();
    const foundProduct = allProducts.find(
      (p) => p.name.toLowerCase().includes(item.name.toLowerCase().slice(0, 10)) || p.id === item.id
    );

    if (foundProduct && foundProduct.variants.length > 0) {
      const targetVolume = type === 'decant' ? 10 : (foundProduct.variants.find(v => !v.isDecant)?.volumeMl || 100);
      const variant = foundProduct.variants.find((v) => v.volumeMl === targetVolume) || foundProduct.variants[0];
      this.cartService.addItem(foundProduct, variant, 1);
    }

    const label = type === 'decant' ? item.decantLabel : item.fullboxLabel;
    this.toastMessage.set(`Đã thêm ${item.name} (${label}) vào giỏ hàng`);

    setTimeout(() => {
      this.toastMessage.set(null);
    }, 3500);
  }

  navigateToProduct(item: BestsellerProduct): void {
    // Tìm ID sản phẩm trong catalog để điều hướng
    const allProducts = this.apiService.products();
    const found = allProducts.find(
      (p) => p.name.toLowerCase().includes(item.name.toLowerCase().slice(0, 10)) || p.id === item.id
    );
    if (found) {
      this.router.navigate(['/products', found.id]);
    } else {
      this.router.navigate(['/products']);
    }
  }

  onSubscribeVoucher(): void {
    if (this.emailInput().trim()) {
      this.isVoucherSubscribed.set(true);
    }
  }
}
