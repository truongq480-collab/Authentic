import { Component, ChangeDetectionStrategy, signal } from '@angular/core';
import { ProductCardComponent } from '../../../shared/components/product-card/product-card.component';
import { MOCK_PERFUMES } from '../../../mock-data/perfumes.mock';
import { Perfume } from '../../../core/models/product.model';

@Component({
  selector: 'app-product-list',
  imports: [ProductCardComponent],
  templateUrl: './product-list.component.html',
  styleUrl: './product-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductListComponent {
  readonly products = signal<Perfume[]>(MOCK_PERFUMES);
  readonly selectedFilter = signal<string>('all');

  setFilter(filter: string): void {
    this.selectedFilter.set(filter);
  }
}
