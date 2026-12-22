// [FLOW-09] Marketing & CRM (Admin) — Quản trị Bài viết Blog (/admin/blog-cms)
/**
 * @file blog-cms.component.ts
 * @description Quản Trị Tin Tức & Bài Viết (Admin News & Editorial CMS).
 * Tuân thủ 100% Sơ đồ ERD Bảng 4.1 `news` (`id`, `title`, `summary/excerpt`, `content`,
 * `image/thumbnail`, `slug`, `is_active/isPublished`, `created_at`, `updated_at`).
 * Hỗ trợ CRUD thật với MongoDB, Reactive Forms, xem trước Google SERP `authentic.vn` và xác nhận xóa.
 */

import {
  Component,
  ChangeDetectionStrategy,
  signal,
  computed,
  inject,
  OnInit,
  DestroyRef,
  ElementRef,
  viewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';
import { Article } from '../../../core/models/article.model';

export interface AdminArticleView {
  raw: Article;
  id: string;
  title: string;
  slug: string;
  category: string;
  excerpt: string;
  content: string;
  author: string;
  thumbnail: string;
  tags: string[];
  readTimeMinutes: number;
  views: number;
  isPublished: boolean;
  updatedAtStr: string;
}

export interface SafePreviewBlock {
  type: 'h2' | 'h3' | 'quote' | 'list' | 'image' | 'paragraph';
  text: string;
}

export const STANDARD_ARTICLE_CATEGORIES = [
  'Kiến Thức Mùi Hương',
  'Cẩm Nang Lưu Hương',
  'Xu Hướng Nước Hoa',
  'Review & So Sánh',
] as const;

const LEGACY_CATEGORY_MAP: Record<string, string> = {
  'trends-2025': 'Xu Hướng Nước Hoa',
  'guide-sillage': 'Cẩm Nang Lưu Hương',
  'review-battle': 'Review & So Sánh',
};

@Component({
  selector: 'app-admin-blog-cms',
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterLink, PaginationComponent],
  templateUrl: './blog-cms.component.html',
  styleUrl: './blog-cms.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'handleEscape()',
  },
})
export class BlogCmsComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly authService = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  readonly contentEditorRef = viewChild<ElementRef<HTMLTextAreaElement>>('contentEditor');
  readonly standardCategories = STANDARD_ARTICLE_CATEGORIES;

  readonly rawArticles = signal<Article[]>([]);

  // Bộ lọc & phân trang
  readonly searchQuery = signal<string>('');
  readonly categoryFilter = signal<string>('all');
  readonly statusFilter = signal<'all' | 'published' | 'draft'>('all');
  readonly currentPage = signal<number>(1);
  readonly pageSize = signal<number>(6);

  readonly hasActiveFilters = computed<boolean>(
    () =>
      this.searchQuery().trim().length > 0 ||
      this.categoryFilter() !== 'all' ||
      this.statusFilter() !== 'all',
  );

  // Slide-over Drawer (Tạo mới / Chỉnh sửa)
  readonly isDrawerOpen = signal<boolean>(false);
  readonly drawerTab = signal<'write' | 'preview'>('write');
  readonly editingArticleId = signal<string | null>(null);
  readonly isSaving = signal<boolean>(false);
  readonly formError = signal<string | null>(null);
  readonly uploadError = signal<string | null>(null);

  // Modal xác nhận xóa
  readonly pendingDeleteArticle = signal<AdminArticleView | null>(null);
  readonly isDeleting = signal<boolean>(false);

  // Toast phản hồi
  readonly toastMessage = signal<string | null>(null);

  // Reactive Form chuẩn ERD Bảng 4.1 `news`
  readonly articleForm = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(255)]],
    slug: ['', [Validators.maxLength(280)]],
    category: ['Kiến Thức Mùi Hương', [Validators.required]],
    author: ['Authentic Editorial', [Validators.required]],
    thumbnail: [''],
    excerpt: ['', [Validators.maxLength(500)]],
    content: ['', [Validators.required, Validators.minLength(10)]],
    tagsText: [''],
    readTimeMinutes: [5, [Validators.required, Validators.min(1), Validators.max(60)]],
    isPublished: [true],
  });

  readonly formPreview = signal(this.articleForm.getRawValue());

  ngOnInit(): void {
    this.articleForm.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.formPreview.set(this.articleForm.getRawValue());
      });

    this.refreshData(false);
  }

  refreshData(showFeedback = true): void {
    this.apiService
      .fetchArticles()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((list) => {
        this.rawArticles.set(list || []);
        if (showFeedback) {
          this.showToast(`Đã đồng bộ ${(list || []).length} bài viết từ máy chủ.`);
        }
      });
  }

  readonly articlesList = computed<AdminArticleView[]>(() => {
    return this.rawArticles().map((a) => ({
      raw: a,
      id: a.id,
      title: a.title,
      slug: (a.slug || '').replace(/^\/+/, ''),
      category: LEGACY_CATEGORY_MAP[a.category] || a.category || 'Kiến Thức Mùi Hương',
      excerpt: a.summary || a.excerpt || '',
      content: a.content || '',
      author: a.author || 'Authentic Editorial',
      thumbnail: a.image || a.thumbnail || '',
      tags: Array.isArray(a.tags) ? a.tags : [],
      readTimeMinutes: a.readTimeMinutes || 5,
      views: a.views || 0,
      isPublished: a.isActive !== undefined ? a.isActive : a.isPublished !== false,
      updatedAtStr: a.publishedAt
        ? new Date(a.publishedAt).toLocaleDateString('vi-VN')
        : 'Chưa cập nhật',
    }));
  });

  /** Parse nội dung Markdown cơ bản thành các khối an toàn (Zero innerHTML / Zero XSS) */
  readonly safePreviewBlocks = computed<SafePreviewBlock[]>(() => {
    const raw = this.formPreview().content || '';
    const lines = raw.split(/\r?\n/);
    const blocks: SafePreviewBlock[] = [];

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
      } else if (/^!\[[^\]]*\]\((https?:\/\/[^)]+|data:image\/[^)]+)\)$/.test(trimmed)) {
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

  readonly availableCategories = computed<string[]>(() => {
    const set = new Set<string>();
    for (const a of this.articlesList()) {
      if (a.category) set.add(a.category);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  });

  // 4 KPI 100% dữ liệu thật từ MongoDB (chuẩn ERD 4.1 `news`)
  readonly totalArticlesCount = computed(() => this.articlesList().length);
  readonly publishedCount = computed(
    () => this.articlesList().filter((a) => a.isPublished).length
  );
  readonly draftCount = computed(
    () => this.articlesList().filter((a) => !a.isPublished).length
  );
  readonly withThumbnailCount = computed(
    () => this.articlesList().filter((a) => Boolean(a.thumbnail && a.thumbnail.trim())).length
  );

  // Lọc & phân trang
  readonly filteredArticles = computed<AdminArticleView[]>(() => {
    const q = this.searchQuery().toLowerCase().trim();
    const cat = this.categoryFilter();
    const st = this.statusFilter();

    return this.articlesList().filter((a) => {
      const matchQ =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.slug.toLowerCase().includes(q) ||
        a.excerpt.toLowerCase().includes(q) ||
        a.author.toLowerCase().includes(q);
      const matchCat = cat === 'all' || a.category === cat;
      const matchSt =
        st === 'all' ||
        (st === 'published' && a.isPublished) ||
        (st === 'draft' && !a.isPublished);
      return matchQ && matchCat && matchSt;
    });
  });

  readonly pagedArticles = computed<AdminArticleView[]>(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredArticles().slice(start, start + this.pageSize());
  });

  onFilterChange(): void {
    this.currentPage.set(1);
  }

  resetFilters(): void {
    this.searchQuery.set('');
    this.categoryFilter.set('all');
    this.statusFilter.set('all');
    this.currentPage.set(1);
  }

  openCreateDrawer(): void {
    this.editingArticleId.set(null);
    this.drawerTab.set('write');
    this.formError.set(null);
    this.uploadError.set(null);
    const defaultAuthor = this.authService.currentUser()?.name || 'Authentic Editorial';
    this.articleForm.reset({
      title: '',
      slug: '',
      category: 'Kiến Thức Mùi Hương',
      author: defaultAuthor,
      thumbnail: '',
      excerpt: '',
      content: '',
      tagsText: '',
      readTimeMinutes: 5,
      isPublished: true,
    });
    this.formPreview.set(this.articleForm.getRawValue());
    this.isDrawerOpen.set(true);
  }

  openEditDrawer(art: AdminArticleView): void {
    this.editingArticleId.set(art.id);
    this.drawerTab.set('write');
    this.formError.set(null);
    this.uploadError.set(null);
    this.articleForm.reset({
      title: art.title,
      slug: art.slug,
      category: art.category,
      author: art.author,
      thumbnail: art.thumbnail,
      excerpt: art.excerpt,
      content: art.content,
      tagsText: art.tags.join(', '),
      readTimeMinutes: art.readTimeMinutes,
      isPublished: art.isPublished,
    });
    this.formPreview.set(this.articleForm.getRawValue());
    this.isDrawerOpen.set(true);
  }

  /** Chèn nhanh cú pháp định dạng tại vị trí con trỏ trong ô nội dung */
  insertMarkdown(kind: 'h2' | 'h3' | 'bold' | 'italic' | 'quote' | 'list' | 'image'): void {
    const el = this.contentEditorRef()?.nativeElement;
    const current = this.articleForm.controls.content.value || '';
    const start = el ? el.selectionStart : current.length;
    const end = el ? el.selectionEnd : current.length;
    const selected = current.slice(start, end);

    const snippets: Record<typeof kind, string> = {
      h2: `\n## ${selected || 'Tiêu đề mục chính'}\n`,
      h3: `\n### ${selected || 'Tiêu đề mục phụ'}\n`,
      bold: `**${selected || 'chữ in đậm'}**`,
      italic: `*${selected || 'chữ in nghiêng'}*`,
      quote: `\n> ${selected || 'Trích dẫn nhận định chuyên gia mùi hương'}\n`,
      list: `\n- ${selected || 'Ý chính thứ nhất'}\n- Ý chính thứ hai\n`,
      image: `\n![Mô tả ảnh minh họa](https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=900)\n`,
    };

    const next = current.slice(0, start) + snippets[kind] + current.slice(end);
    this.articleForm.controls.content.setValue(next);
    if (el) {
      el.focus();
    }
  }

  /** Tải ảnh bìa trực tiếp từ máy tính (kiểm tra định dạng & giới hạn ≤ 2MB) */
  onThumbnailFileSelected(event: Event): void {
    this.uploadError.set(null);
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      this.uploadError.set('Chỉ hỗ trợ ảnh định dạng JPG, PNG hoặc WebP.');
      input.value = '';
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      this.uploadError.set('Dung lượng ảnh vượt quá 2MB. Vui lòng chọn ảnh nhẹ hơn.');
      input.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        this.articleForm.controls.thumbnail.setValue(reader.result);
        this.showToast(`Đã tải ảnh bìa "${file.name}" lên biểu mẫu.`);
      }
    };
    reader.readAsDataURL(file);
    input.value = '';
  }

  closeDrawer(): void {
    this.isDrawerOpen.set(false);
    this.editingArticleId.set(null);
    this.formError.set(null);
  }

  handleEscape(): void {
    if (this.pendingDeleteArticle()) {
      this.pendingDeleteArticle.set(null);
    } else if (this.isDrawerOpen()) {
      this.closeDrawer();
    }
  }

  generateSlugFromTitle(): void {
    const title = this.articleForm.controls.title.value;
    const slug = this.toVietnameseSlug(title);
    if (slug) {
      this.articleForm.controls.slug.setValue(slug);
    }
  }

  submitArticleForm(): void {
    this.formError.set(null);
    if (this.articleForm.invalid) {
      this.articleForm.markAllAsTouched();
      this.formError.set('Vui lòng nhập tiêu đề (≥ 5 ký tự) và nội dung bài viết (≥ 10 ký tự).');
      return;
    }

    const val = this.articleForm.getRawValue();
    const cleanSlug = val.slug.trim()
      ? this.toVietnameseSlug(val.slug)
      : this.toVietnameseSlug(val.title);

    const tags = val.tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const summaryVal = val.excerpt.trim() || val.title.trim();
    const imageVal = val.thumbnail.trim();
    const payload: Partial<Article> = {
      title: val.title.trim(),
      slug: cleanSlug,
      category: val.category.trim(),
      author: val.author.trim(),
      image: imageVal,
      thumbnail: imageVal,
      summary: summaryVal,
      excerpt: summaryVal,
      content: val.content.trim(),
      tags,
      readTimeMinutes: Math.max(1, Number(val.readTimeMinutes) || 5),
      isActive: val.isPublished,
      isPublished: val.isPublished,
    };

    this.isSaving.set(true);
    const editId = this.editingArticleId();

    if (editId) {
      this.apiService
        .updateArticle(editId, payload)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((updated) => {
          this.isSaving.set(false);
          if (updated) {
            this.rawArticles.update((list) =>
              list.map((a) => (a.id === editId ? updated : a))
            );
            this.closeDrawer();
            this.showToast(`Đã cập nhật bài viết "${updated.title}".`);
          } else {
            this.formError.set('Không thể cập nhật bài viết. Hãy kiểm tra quyền Admin hoặc khởi động lại Backend.');
          }
        });
    } else {
      this.apiService
        .createArticle(payload)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((created) => {
          this.isSaving.set(false);
          if (created) {
            this.rawArticles.update((list) => [created, ...list]);
            this.closeDrawer();
            this.showToast(`Đã tạo bài viết "${created.title}" thành công.`);
          } else {
            this.formError.set('Không thể tạo bài viết (đường dẫn slug có thể bị trùng hoặc Backend cần khởi động lại).');
          }
        });
    }
  }

  togglePublishStatus(art: AdminArticleView): void {
    const nextPublished = !art.isPublished;
    this.apiService
      .updateArticle(art.id, { isActive: nextPublished, isPublished: nextPublished })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((updated) => {
        if (updated) {
          this.rawArticles.update((list) =>
            list.map((a) => (a.id === art.id ? updated : a))
          );
          this.showToast(
            nextPublished
              ? `Đã công khai bài viết "${art.title}".`
              : `Đã chuyển bài viết "${art.title}" sang Bản nháp (ẩn).`
          );
        } else {
          this.showToast('Không thể cập nhật trạng thái bài viết.');
        }
      });
  }

  requestDelete(art: AdminArticleView): void {
    this.pendingDeleteArticle.set(art);
  }

  cancelDelete(): void {
    this.pendingDeleteArticle.set(null);
  }

  confirmDelete(): void {
    const target = this.pendingDeleteArticle();
    if (!target || this.isDeleting()) return;

    this.isDeleting.set(true);
    this.apiService
      .deleteArticle(target.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => {
        this.isDeleting.set(false);
        if (res.success) {
          this.rawArticles.update((list) => list.filter((a) => a.id !== target.id));
          this.pendingDeleteArticle.set(null);
          this.showToast(`Đã xóa bài viết "${target.title}".`);
        } else {
          this.showToast('Không thể xóa bài viết. Vui lòng thử lại.');
        }
      });
  }

  private toVietnameseSlug(text: string): string {
    return (text || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'd')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => {
      if (this.toastMessage() === msg) {
        this.toastMessage.set(null);
      }
    }, 3500);
  }
}
