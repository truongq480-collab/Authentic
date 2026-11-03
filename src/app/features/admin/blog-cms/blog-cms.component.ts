/**
 * @file blog-cms.component.ts
 * @description Quản Trị Bài Viết & Blog Chuyên Gia (Atelier Journal CMS Editorial Suite).
 * Phân hệ Content Marketing & Kiến Thức Mùi Hương: Quản lý ấn phẩm, SEO rich snippets,
 * gắn link sản phẩm lọ chiết trực tiếp trong bài (Decant Pinning CTA) và drawer biên tập nhanh.
 */

import {
  Component,
  ChangeDetectionStrategy,
  signal,
  computed,
  inject,
  OnInit,
  DestroyRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';
import { Article } from '../../../core/models/article.model';

export interface LinkedProduct {
  name: string;
  price: string;
  stock: string;
  image: string;
}

export interface ArticleCmsItem {
  id: string;
  index: string;
  title: string;
  slug: string;
  category: string;
  author: string;
  authorRole: string;
  attachedDecant?: string;
  views: number | string;
  viewsGrowth?: string;
  status: 'published' | 'draft' | 'pending';
  statusLabel: string;
  updatedAt: string;
  seoScore: number;
  coverImage?: string;
  seoTitle?: string;
  metaDescription?: string;
  focusKeyword?: string;
  linkedProduct?: LinkedProduct;
}

@Component({
  selector: 'app-admin-blog-cms',
  imports: [CommonModule, FormsModule, RouterLink, PaginationComponent],
  templateUrl: './blog-cms.component.html',
  styleUrl: './blog-cms.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BlogCmsComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  // Danh sách bài viết Atelier Journal CMS (kết nối trực tiếp API MongoDB)
  readonly articles = signal<ArticleCmsItem[]>([]);

  readonly totalArticlesCount = computed(() => this.articles().length);
  readonly publishedArticlesCount = computed(
    () => this.articles().filter((a) => a.status === 'published').length
  );
  readonly draftArticlesCount = computed(
    () => this.articles().filter((a) => a.status === 'draft').length
  );
  readonly totalViewsCount = computed(() =>
    this.articles().reduce((sum, a) => sum + (typeof a.views === 'number' ? a.views : 0), 0)
  );
  readonly averageSeoScore = computed(() => {
    const list = this.articles();
    if (list.length === 0) return 92;
    return Math.round(list.reduce((sum, a) => sum + (a.seoScore || 0), 0) / list.length);
  });
  readonly availableAuthors = computed(() => {
    const set = new Set<string>();
    this.articles().forEach((a) => {
      if (a.author) set.add(a.author);
    });
    return Array.from(set);
  });

  ngOnInit(): void {
    this.apiService
      .fetchArticles()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((list) => {
        if (list) {
          const mapped = list.map((a, i) => this.mapToCmsItem(a, i));
          this.articles.set(mapped);
          if (mapped.length > 0 && !this.selectedArticleId()) {
            this.selectedArticleId.set(mapped[0].id);
            this.seoTitleInput.set(mapped[0].seoTitle || mapped[0].title);
            this.metaDescInput.set(mapped[0].metaDescription || '');
            this.focusKeywordInput.set(mapped[0].focusKeyword || '');
          }
        }
      });
  }

  private mapToCmsItem(a: Article, index: number): ArticleCmsItem {
    return {
      id: a.id,
      index: String(index + 1).padStart(2, '0'),
      title: a.title,
      slug: a.slug.startsWith('/') ? a.slug : `/blog/${a.slug}`,
      category: a.category,
      author: a.author || this.authService.currentUser()?.name || 'Sommelier Chuyên Môn',
      authorRole: 'Senior Sommelier',
      attachedDecant: '10ml Decant Privé',
      views: a.views || 0,
      viewsGrowth: '+15%',
      status: a.isPublished !== false ? 'published' : 'draft',
      statusLabel: a.isPublished !== false ? 'Đã Xuất Bản' : 'Bản Nháp',
      updatedAt: a.publishedAt ? new Date(a.publishedAt).toLocaleDateString('vi-VN') : 'Gần đây',
      seoScore: 94,
      coverImage: a.thumbnail,
      seoTitle: a.title,
      metaDescription: a.excerpt,
      focusKeyword: a.tags?.[0] || 'nước hoa niche',
    };
  }

  // Bộ lọc
  readonly searchKeyword = signal<string>('');
  readonly selectedCategory = signal<string>('');
  readonly selectedStatus = signal<string>('');
  readonly selectedAuthor = signal<string>('');
  readonly activeQuickTag = signal<string | null>(null);

  // Bài viết đang chọn xem/sửa SEO ở cột phải
  readonly selectedArticleId = signal<string | null>(null);
  readonly selectedArticle = computed(() => {
    const list = this.articles();
    if (list.length === 0) return null;
    const currentId = this.selectedArticleId();
    return (currentId ? list.find((a) => a.id === currentId) : null) || list[0];
  });

  // Inputs SEO form
  readonly seoTitleInput = signal<string>('');
  readonly metaDescInput = signal<string>('');
  readonly focusKeywordInput = signal<string>('');

  // Modal / Drawer Viết bài mới
  readonly isDrawerOpen = signal<boolean>(false);
  readonly newTitle = signal<string>('');
  readonly newCategory = signal<string>('Nghệ thuật phối hương Layering');
  readonly newAuthor = signal<string>(
    this.authService.currentUser()?.name
      ? `${this.authService.currentUser()!.name} (Sommelier)`
      : 'Sommelier Chuyên Môn'
  );
  readonly newHook = signal<string>('');
  readonly selectedFragranceFamilies = signal<string[]>(['Phương Đông (Amber/Oriental)']);

  // Thông báo Toast
  readonly toastMessage = signal<string | null>(null);

  // Danh sách bài viết đã lọc
  readonly filteredArticles = computed(() => {
    const q = this.searchKeyword().toLowerCase().trim();
    const cat = this.selectedCategory();
    const st = this.selectedStatus();
    const auth = this.selectedAuthor();
    const quick = this.activeQuickTag();

    return this.articles().filter((item) => {
      // 1. Text search
      const matchQ =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.author.toLowerCase().includes(q);

      // 2. Chuyên mục
      let matchCat = true;
      if (cat === 'preservation') matchCat = item.category.includes('Bảo Quản');
      else if (cat === 'authenticity') matchCat = item.category.includes('Phân Biệt');
      else if (cat === 'niche-reviews') matchCat = item.category.includes('Review');
      else if (cat === 'layering') matchCat = item.category.includes('Phối Hương');

      // 3. Trạng thái
      let matchSt = true;
      if (st === 'published') matchSt = item.status === 'published';
      else if (st === 'draft') matchSt = item.status === 'draft';
      else if (st === 'pending') matchSt = item.status === 'pending';

      // 4. Tác giả
      let matchAuth = true;
      if (auth) matchAuth = item.author.toLowerCase().includes(auth.toLowerCase());

      // 5. Quick tag
      let matchQuick = true;
      if (quick === 'decant') matchQuick = !!item.attachedDecant;
      else if (quick === 'seo90') matchQuick = item.seoScore >= 90;
      else if (quick === 'amber') matchQuick = /amber|oud|gỗ/i.test(item.title + ' ' + item.category);
      else if (quick === 'bestseller') matchQuick = item.seoScore >= 95;

      return matchQ && matchCat && matchSt && matchAuth && matchQuick;
    });
  });

  // --- PHÂN TRANG (PAGINATION) ---
  readonly currentPage = signal<number>(1);
  readonly pageSize = signal<number>(4);

  /** Danh sách bài viết cắt theo trang */
  readonly pagedArticles = computed<ArticleCmsItem[]>(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredArticles().slice(start, start + this.pageSize());
  });

  selectArticleForSeo(art: ArticleCmsItem): void {
    this.selectedArticleId.set(art.id);
    if (art.seoTitle) this.seoTitleInput.set(art.seoTitle);
    if (art.metaDescription) this.metaDescInput.set(art.metaDescription);
    if (art.focusKeyword) this.focusKeywordInput.set(art.focusKeyword);
    this.showToast(`Đã chọn ấn phẩm "${art.title}" để cấu hình SEO & gắn sản phẩm!`);
  }

  toggleQuickTag(tag: string): void {
    if (this.activeQuickTag() === tag) {
      this.activeQuickTag.set(null);
    } else {
      this.activeQuickTag.set(tag);
      this.showToast(`Đã kích hoạt bộ lọc gợi ý nhanh.`);
    }
  }

  openEditorDrawer(): void {
    this.isDrawerOpen.set(true);
  }

  closeEditorDrawer(): void {
    this.isDrawerOpen.set(false);
  }

  toggleFragranceFamily(family: string): void {
    this.selectedFragranceFamilies.update((list) =>
      list.includes(family) ? list.filter((f) => f !== family) : [...list, family]
    );
  }

  saveQuickDraft(): void {
    const title = this.newTitle().trim();
    if (!title) {
      this.showToast('Vui lòng nhập tiêu đề ấn phẩm trước khi lưu.');
      return;
    }

    const newArticle: ArticleCmsItem = {
      id: `art-${Date.now()}`,
      index: `0${this.articles().length + 1}`,
      title,
      slug: `/blog/${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}`,
      category: this.newCategory(),
      author: this.newAuthor().split('(')[0].trim(),
      authorRole: 'Sommelier',
      views: '--',
      status: 'draft',
      statusLabel: 'Bản Nháp',
      updatedAt: 'Vừa xong',
      seoScore: 82,
      seoTitle: title,
      metaDescription: this.newHook() || title,
      focusKeyword: this.selectedFragranceFamilies()[0] || 'nước hoa chiết',
    };

    this.articles.update((list) => [newArticle, ...list]);
    this.selectedArticleId.set(newArticle.id);
    this.closeEditorDrawer();
    this.showToast(`Đã lưu bản nháp ấn phẩm "${title}" thành công!`);
  }

  saveSeoConfig(): void {
    const artId = this.selectedArticleId();
    if (!artId) return;
    this.articles.update((list) =>
      list.map((a) =>
        a.id === artId
          ? {
              ...a,
              seoTitle: this.seoTitleInput(),
              metaDescription: this.metaDescInput(),
              focusKeyword: this.focusKeywordInput(),
              seoScore: Math.min(100, Math.max(90, a.seoScore + 2)),
            }
          : a
      )
    );
    this.showToast(`Đã lưu cấu hình Google SERP & Meta tags cho bài viết!`);
  }

  removeLinkedProduct(): void {
    const artId = this.selectedArticleId();
    if (!artId) return;
    this.articles.update((list) =>
      list.map((a) => (a.id === artId ? { ...a, linkedProduct: undefined, attachedDecant: undefined } : a))
    );
    this.showToast('Đã gỡ bỏ thẻ gắn chai chiết khỏi bài viết.');
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => {
      this.toastMessage.set(null);
    }, 3500);
  }
}
