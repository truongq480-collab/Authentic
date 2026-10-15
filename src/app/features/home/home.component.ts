import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { RouterLink, Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs';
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
  private readonly router = inject(Router);

  readonly featuredPerfumes = signal<Perfume[]>(MOCK_PERFUMES.slice(0, 4));
  readonly isDecantPriveMode = signal<boolean>(false);

  constructor() {
    this.checkDecantMode(this.router.url);

    this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe((e) => {
        this.checkDecantMode(e.urlAfterRedirects);
      });
  }

  private checkDecantMode(url: string): void {
    this.isDecantPriveMode.set(url.includes('/decant'));
  }
}
