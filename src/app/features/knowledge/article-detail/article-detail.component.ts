/**
 * @file article-detail.component.ts
 * @description Trang Đọc Chi Tiết Bài Viết / Tin Tức (ERD Bảng 4.1 `news`: `/knowledge/:slug`).
 * Render nội dung Markdown theo khối an toàn (Zero innerHTML / Zero XSS).
 */

import {
  Component,
  ChangeDetectionStrategy,
  inject,
  signal,
  computed,
  OnInit,
  DestroyRef,
} from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { switchMap, of, map } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { Article } from '../../../core/models/article.model';

export interface ArticleContentBlock {
  type: 'h2' | 'h3' | 'quote' | 'list' | 'image' | 'paragraph';
  text: string;
}

@Component({
  selector: 'app-article-detail',
  imports: [RouterLink],
  templateUrl: './article-detail.component.html',
  styleUrl: './article-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ArticleDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly apiService = inject(ApiService);
  private readonly titleService = inject(Title);
  private readonly destroyRef = inject(DestroyRef);

  readonly isLoading = signal<boolean>(true);
  readonly article = signal<Article | null>(null);
  readonly allArticles = signal<Article[]>([]);

  readonly coverImage = computed<string>(() => {
    const a = this.article();
    return a?.image || a?.thumbnail || '';
  });

  readonly articleSummary = computed<string>(() => {
    const a = this.article();
    return a?.summary || a?.excerpt || '';
  });

  readonly publishedDateLabel = computed<string>(() => {
    const raw = this.article()?.publishedAt;
    if (!raw) return 'Cập nhật gần đây';
    const d = new Date(raw);
    return Number.isNaN(d.getTime()) ? 'Cập nhật gần đây' : d.toLocaleDateString('vi-VN');
  });

  /** Parse nội dung bài viết thành các khối an toàn, không dùng innerHTML */
  readonly contentBlocks = computed<ArticleContentBlock[]>(() => {
    const raw = this.article()?.content || '';
    const lines = raw.split(/\r?\n/);
    const blocks: ArticleContentBlock[] = [];

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      if (trimmed.startsWith('### ')) {
        blocks.push({ type: 'h3', text: trimmed.slice(4) });
      } else if (trimmed.startsWith('## ')) {
        blocks.push({ type: 'h2', text: trimmed.slice(3) });
      } else if (trimmed.startsWith('> ')) {
        blocks.push({ type: 'quote', text: trimmed.slice(2) });
      } else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        blocks.push({ type: 'list', text: trimmed.slice(2) });
      } else if (/^!\[[^\]]*\]\((https?:\/\/[^)]+|\/[^)]+|data:image\/[^)]+)\)$/.test(trimmed)) {
        const match = trimmed.match(/\(([^)]+)\)/);
        if (match?.[1]) {
          blocks.push({ type: 'image', text: match[1] });
        }
      } else {
        blocks.push({ type: 'paragraph', text: trimmed.replace(/\*\*|__/g, '') });
      }
    }
    return blocks;
  });

  readonly relatedArticles = computed<Article[]>(() => {
    const current = this.article();
    if (!current) return [];
    return this.allArticles()
      .filter((a) => a.id !== current.id && (a.isActive ?? a.isPublished) !== false)
      .slice(0, 3);
  });

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        switchMap((params) => {
          const slug = (params.get('slug') || '').trim();
          if (!slug) {
            return of({ list: [] as Article[], found: null as Article | null });
          }
          this.isLoading.set(true);
          return this.apiService.fetchArticles().pipe(
            map((list) => {
              const activeList = (list || []).filter((a) => (a.isActive ?? a.isPublished) !== false);
              const found =
                activeList.find(
                  (a) =>
                    (a.slug || '').replace(/^\/+/, '').toLowerCase() === slug.toLowerCase() ||
                    a.id === slug
                ) || null;
              return { list: activeList, found };
            })
          );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(({ list, found }) => {
        this.allArticles.set(list);
        this.article.set(found);
        this.isLoading.set(false);
        this.titleService.setTitle(
          found
            ? `${found.title} | Tạp Chí AUTHENTIC`
            : 'Không Tìm Thấy Bài Viết | Tạp Chí AUTHENTIC'
        );
      });
  }
}
