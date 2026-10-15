import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { ApiService } from '../../../core/services/api.service';
import { Perfume } from '../../../core/models/product.model';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { calculateDecantPrice, generateAllDecantVariants } from '../../../core/utils/decant-pricing.util';

@Component({
  selector: 'app-product-management',
  imports: [CurrencyVndPipe],
  templateUrl: './product-management.component.html',
  styleUrl: './product-management.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductManagementComponent {
  private readonly apiService = inject(ApiService);

  readonly perfumes = this.apiService.products;

  // Configurable dynamic pricing parameters
  readonly lossRatePercent = signal<number>(1.5);
  readonly multiplier2ml = signal<number>(2.0);
  readonly multiplier5ml = signal<number>(1.5);
  readonly multiplier10ml = signal<number>(1.3);
  readonly multiplier20ml = signal<number>(1.15);

  readonly savedToast = signal<boolean>(false);

  getCalculatedPrice(perfume: Perfume, volumeMl: number): number {
    let mul = 1.3;
    if (volumeMl === 2) mul = this.multiplier2ml();
    else if (volumeMl === 5) mul = this.multiplier5ml();
    else if (volumeMl === 10) mul = this.multiplier10ml();
    else if (volumeMl === 20) mul = this.multiplier20ml();

    return calculateDecantPrice(perfume.fullboxPrice, perfume.originalVolumeMl, volumeMl, mul);
  }

  saveConfig(): void {
    const customMultipliers: Record<number, number> = {
      2: this.multiplier2ml(),
      5: this.multiplier5ml(),
      10: this.multiplier10ml(),
      20: this.multiplier20ml(),
    };

    for (const p of this.perfumes()) {
      const baseSku = p.id.replace('PROD-', '');
      const updatedVariants = generateAllDecantVariants(
        baseSku,
        p.fullboxPrice,
        p.originalVolumeMl,
        customMultipliers
      );
      this.apiService.updateProduct({
        ...p,
        variants: updatedVariants,
      });
    }

    this.savedToast.set(true);
    setTimeout(() => this.savedToast.set(false), 3000);
  }
}
