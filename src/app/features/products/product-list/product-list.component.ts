import { Component, ChangeDetectionStrategy, signal, computed, inject } from '@angular/core';
import { ProductCardComponent } from '../../../shared/components/product-card/product-card.component';
import { ApiService } from '../../../core/services/api.service';
import { Perfume } from '../../../core/models/product.model';

@Component({
  selector: 'app-product-list',
  imports: [ProductCardComponent],
  templateUrl: './product-list.component.html',
  styleUrl: './product-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductListComponent {
  private readonly apiService = inject(ApiService);

  readonly allProducts = this.apiService.products;
  readonly selectedFilter = signal<'all' | 'decant' | 'fullbox'>('all');

  readonly filteredProducts = computed<Perfume[]>(() => {
    const list = this.allProducts().filter((p) => p.isActive);
    const filter = this.selectedFilter();

    if (filter === 'decant') {
      return list.filter((p) => p.variants.some((v) => v.isDecant));
    }
    if (filter === 'fullbox') {
      return list.filter((p) => p.variants.some((v) => !v.isDecant));
    }
    return list;
  });

  setFilter(filter: 'all' | 'decant' | 'fullbox'): void {
    this.selectedFilter.set(filter);
  }
}
