import { Component, ChangeDetectionStrategy, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { KnowledgeCategory } from '../models/knowledge.model';
import {
  MOCK_KNOWLEDGE_CATEGORIES,
  MOCK_QUICK_METRICS,
  MOCK_SPOTLIGHT_ARTICLE,
  MOCK_KNOWLEDGE_PILLARS,
  MOCK_AUTH_FAKE_POINTS,
  MOCK_POPULAR_ARTICLES,
  MOCK_RELATED_DECANTS,
} from '../../../mock-data/knowledge.mock';

@Component({
  selector: 'app-knowledge-page',
  imports: [CommonModule, FormsModule, RouterLink, CurrencyVndPipe],
  templateUrl: './knowledge-page.component.html',
  styleUrl: './knowledge-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KnowledgePageComponent {
  // Master Data Signals
  readonly categories = signal(MOCK_KNOWLEDGE_CATEGORIES);
  readonly quickMetrics = signal(MOCK_QUICK_METRICS);
  readonly spotlightArticle = signal(MOCK_SPOTLIGHT_ARTICLE);
  readonly pillars = signal(MOCK_KNOWLEDGE_PILLARS);
  readonly authFakePoints = signal(MOCK_AUTH_FAKE_POINTS);
  readonly popularArticles = signal(MOCK_POPULAR_ARTICLES);
  readonly relatedDecants = signal(MOCK_RELATED_DECANTS);

  // Interactive Filter Signals
  readonly searchQuery = signal<string>('');
  readonly selectedCategory = signal<KnowledgeCategory>('all');
  readonly emailSubscription = signal<string>('');
  readonly isSubscribed = signal<boolean>(false);

  // Derived Reactive Articles List
  readonly filteredPopularArticles = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const category = this.selectedCategory();

    return this.popularArticles().filter((article) => {
      // Category filtering
      const matchesCategory = category === 'all' || article.category === category;

      // Text search query
      const matchesSearch =
        !query ||
        article.title.toLowerCase().includes(query) ||
        article.summary.toLowerCase().includes(query) ||
        article.author.toLowerCase().includes(query);

      return matchesCategory && matchesSearch;
    });
  });

  /**
   * Set active knowledge category filter
   */
  setCategory(cat: KnowledgeCategory): void {
    this.selectedCategory.set(cat);
  }

  /**
   * Kích hoạt tìm kiếm và cuộn mượt đến danh sách bài viết
   */
  onSearch(): void {
    if (typeof document === 'undefined') return;
    const target = document.getElementById('knowledge-articles-section');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  /**
   * Xóa từ khóa tìm kiếm
   */
  clearSearch(): void {
    this.searchQuery.set('');
  }

  /**
   * Handle weekly newsletter subscription
   */
  onSubscribe(): void {
    const email = this.emailSubscription().trim();
    if (email && email.includes('@')) {
      this.isSubscribed.set(true);
      this.emailSubscription.set('');
    }
  }
}
