import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { ProductCardComponent } from '../../shared/components/product-card/product-card.component';
import { MOCK_PERFUMES } from '../../mock-data/perfumes.mock';
import { Perfume } from '../../core/models/product.model';

@Component({
  selector: 'app-home',
  imports: [RouterLink, ProductCardComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent {
  private readonly route = inject(ActivatedRoute);

  readonly featuredPerfumes = signal<Perfume[]>(MOCK_PERFUMES.slice(0, 4));
  readonly isDecantPriveMode = signal<boolean>(false);

  constructor() {
    this.route.url.subscribe((segments) => {
      const isDecant = segments.some((s) => s.path === 'decant');
      this.isDecantPriveMode.set(isDecant);
    });
  }
}
