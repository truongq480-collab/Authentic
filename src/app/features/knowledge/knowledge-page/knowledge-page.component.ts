// [FLOW-05] Nội dung & Khuyến mãi — Trang Kiến thức hương thơm (/knowledge)
import { Component, ChangeDetectionStrategy, signal, computed, inject, OnInit, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../core/services/api.service';
import { Article } from '../../../core/models/article.model';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { KnowledgeCategory, PopularArticle, SpotlightArticle, RelatedDecantProduct } from '../models/knowledge.model';
import {
  KNOWLEDGE_CATEGORIES,
  DEFAULT_SPOTLIGHT_ARTICLE,
  KNOWLEDGE_PILLARS,
  AUTH_FAKE_POINTS,
} from '../constants/knowledge.constant';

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
  readonly categories = signal(KNOWLEDGE_CATEGORIES);
  readonly popularArticles = signal<PopularArticle[]>([]);
  readonly quickMetrics = computed(() => [
    { value: `${Math.max(1, this.popularArticles().length)}`, label: 'Bài viết chuyên sâu' },
    { value: '100%', label: 'Kiểm chứng chuyên gia' },
    { value: `${this.apiService.brands().length || 11}`, label: 'Nhà hương phân tích' },
    { value: '24h', label: 'Bí kíp lưu hương' },
  ]);
  readonly spotlightArticle = signal<SpotlightArticle>(DEFAULT_SPOTLIGHT_ARTICLE);
  readonly pillars = signal(KNOWLEDGE_PILLARS);
  readonly authFakePoints = signal(AUTH_FAKE_POINTS);
  readonly relatedDecants = computed<RelatedDecantProduct[]>(() => {
    return this.apiService.products().slice(0, 3).map((p) => {
      const decant10 = p.variants?.find((v) => v.volumeMl === 10);
      return {
        id: p.id,
        name: p.name,
        typeText: 'Chai chiết 10ml cao cấp',
        price: decant10?.price || p.variants?.[0]?.price || p.fullboxPrice || 0,
        image: p.thumbnail || p.images?.[0] || 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?q=80&w=800&auto=format&fit=crop',
        slug: p.slug || p.id,
      };
    });
  });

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
        const activeArticles = (apiArticles || []).filter(
          (a) => (a.isActive ?? a.isPublished) !== false
        );
        if (activeArticles.length > 0) {
          const mappedPopular: PopularArticle[] = activeArticles.map((a) =>
            this.mapArticleToPopular(a)
          );
          this.popularArticles.set(mappedPopular);

          const first = activeArticles[0];
          const summaryText = first.summary || first.excerpt || '';
          this.spotlightArticle.set({
            badge: 'Chuyên Đề Mới Nhất',
            categoryTag: first.category || 'Cẩm Nang Mùi Hương',
            readTime: `Đọc trong ${first.readTimeMinutes || 5} phút`,
            title: first.title,
            lead: summaryText || (first.content ? first.content.slice(0, 200) + '...' : ''),
            takeawayPoints: [
              'Bảo quản ở nhiệt độ phòng chuẩn mực 18-22°C.',
              'Tránh tiếp xúc ánh sáng mặt trời trực tiếp và độ ẩm cao.',
              'Kỹ thuật phân tầng hương thơm giữa các nốt trầm xạ hương.',
            ],
            author: {
              name: first.author || 'Ban Biên Tập AUTHENTIC',
              role: 'Hội Đồng Thẩm Hương • AUTHENTIC',
              avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=300&auto=format&fit=crop',
            },
            image: first.image || first.thumbnail || DEFAULT_SPOTLIGHT_ARTICLE.image,
            slug: first.slug || first.id,
          });
        }
      });
  }

  private mapArticleToPopular(a: Article): PopularArticle {
    const summaryText = a.summary || a.excerpt || '';
    return {
      id: a.id,
      category: 'trends-2025',
      categoryLabel: a.category || 'Kiến Thức Niche',
      readTime: `${a.readTimeMinutes || 5} phút đọc`,
      views: `${(a.views || 1200).toLocaleString('vi-VN')} lượt đọc`,
      title: a.title,
      summary: summaryText || (a.content ? a.content.slice(0, 140) + '...' : ''),
      author: a.author || 'Sommelier Authentic',
      image: a.image || a.thumbnail || 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?q=80&w=800&auto=format&fit=crop',
      slug: a.slug || a.id,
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
