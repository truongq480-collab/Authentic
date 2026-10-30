import { Component, ChangeDetectionStrategy, signal, computed, inject, OnInit, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../core/services/api.service';
import { Article } from '../../../core/models/article.model';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { KnowledgeCategory, PopularArticle, SpotlightArticle } from '../models/knowledge.model';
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
export class KnowledgePageComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly destroyRef = inject(DestroyRef);

  // Master Data Signals
  readonly categories = signal(MOCK_KNOWLEDGE_CATEGORIES);
  readonly quickMetrics = signal(MOCK_QUICK_METRICS);
  readonly spotlightArticle = signal<SpotlightArticle>(MOCK_SPOTLIGHT_ARTICLE);
  readonly pillars = signal(MOCK_KNOWLEDGE_PILLARS);
  readonly authFakePoints = signal(MOCK_AUTH_FAKE_POINTS);
  readonly popularArticles = signal<PopularArticle[]>(MOCK_POPULAR_ARTICLES);
  readonly relatedDecants = signal(MOCK_RELATED_DECANTS);

  // Interactive Filter Signals
  readonly searchQuery = signal<string>('');
  readonly selectedCategory = signal<KnowledgeCategory>('all');
  readonly emailSubscription = signal<string>('');
  readonly isSubscribed = signal<boolean>(false);

  ngOnInit(): void {
    this.apiService
      .fetchArticles()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((apiArticles) => {
        if (apiArticles && apiArticles.length > 0) {
          const mappedPopular: PopularArticle[] = apiArticles.map((a) => this.mapArticleToPopular(a));
          this.popularArticles.set(mappedPopular);

          const first = apiArticles[0];
          this.spotlightArticle.set({
            badge: 'Chuyên Đề Mới Nhất',
            categoryTag: first.category || 'Cẩm Nang Mùi Hương',
            readTime: `Đọc trong ${first.readTimeMinutes || 5} phút`,
            title: first.title,
            lead: first.summary || (first.content ? first.content.slice(0, 200) + '...' : ''),
            takeawayPoints: [
              'Bảo quản ở nhiệt độ phòng chuẩn mực 18-22°C.',
              'Tránh tiếp xúc ánh sáng mặt trời trực tiếp và độ ẩm cao.',
              'Kỹ thuật phân tầng hương thơm giữa các nốt trầm xạ hương.',
            ],
            author: {
              name: first.authorName || 'Ngọc Trâm',
              role: 'Senior Fragrance Sommelier • AUTHENTIC',
              avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=300&auto=format&fit=crop',
            },
            image: first.featuredImage || MOCK_SPOTLIGHT_ARTICLE.image,
            slug: first.slug,
          });
        }
      });
  }

  private mapArticleToPopular(a: Article): PopularArticle {
    return {
      id: a.id,
      category: 'trends-2025',
      categoryLabel: a.category || 'Kiến Thức Niche',
      readTime: `${a.readTimeMinutes || 5} phút đọc`,
      views: `${(a.viewsCount || 1200).toLocaleString('vi-VN')} lượt đọc`,
      title: a.title,
      summary: a.summary || (a.content ? a.content.slice(0, 140) + '...' : ''),
      author: a.authorName || 'Sommelier Authentic',
      image: a.featuredImage || 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?q=80&w=800&auto=format&fit=crop',
      slug: a.slug,
    };
  }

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
