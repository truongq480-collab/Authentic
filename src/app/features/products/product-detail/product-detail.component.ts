import { Component, ChangeDetectionStrategy, inject, signal, computed } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MOCK_PERFUMES } from '../../../mock-data/perfumes.mock';
import { Perfume, ProductVariant } from '../../../core/models/product.model';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { PerfumeVolumePipe } from '../../../shared/pipes/perfume-volume.pipe';
import { ConcentrationPipe } from '../../../shared/pipes/concentration.pipe';
import { QuantitySelectorComponent } from '../../../shared/components/quantity-selector/quantity-selector.component';
import { RatingStarsComponent } from '../../../shared/components/rating-stars/rating-stars.component';

@Component({
  selector: 'app-product-detail',
  imports: [
    RouterLink,
    CurrencyVndPipe,
    PerfumeVolumePipe,
    ConcentrationPipe,
    QuantitySelectorComponent,
    RatingStarsComponent,
  ],
  templateUrl: './product-detail.component.html',
  styleUrl: './product-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductDetailComponent {
  private readonly route = inject(ActivatedRoute);

  readonly product = signal<Perfume | null>(null);
  readonly selectedVariant = signal<ProductVariant | null>(null);
  readonly quantity = signal<number>(1);
  readonly addedNotification = signal<boolean>(false);

  readonly selectedPrice = computed<number>(() => {
    return this.selectedVariant()?.price ?? this.product()?.fullboxPrice ?? 0;
  });

  constructor() {
    this.route.paramMap.subscribe((params) => {
      const id = params.get('id');
      const found = MOCK_PERFUMES.find((p) => p.id === id) ?? MOCK_PERFUMES[0];
      this.product.set(found);

      // Default to 10ml variant or first variant
      const defaultVariant = found.variants.find((v) => v.volumeMl === 10) ?? found.variants[0];
      this.selectedVariant.set(defaultVariant);
    });
  }

  selectVariant(variant: ProductVariant): void {
    this.selectedVariant.set(variant);
  }

  onQuantityChange(qty: number): void {
    this.quantity.set(qty);
  }

  addToCart(): void {
    this.addedNotification.set(true);
    setTimeout(() => this.addedNotification.set(false), 3000);
  }
}
