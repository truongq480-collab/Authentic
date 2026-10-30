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

const FALLBACK_CMS_ARTICLES: ArticleCmsItem[] = [
  {
    id: 'art-1',
    index: '01',
    title: 'Cách bảo quản nước hoa chiết không bị bay mùi và biến đổi nốt hương',
    slug: '/blog/bao-quan-nuoc-hoa-chiet-chuan-atelier',
    category: 'Bảo Quản & Chiết',
    author: 'Trần Khắc Tuấn',
    authorRole: 'Lead Sommelier',
    attachedDecant: '10ml Decant',
    views: 18420,
    viewsGrowth: '+18%',
    status: 'published',
    statusLabel: 'Đã Xuất Bản',
    updatedAt: '14:20 Hôm nay',
    seoScore: 96,
    coverImage:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuA_8lagxxiP_iscxV05rjNziWWIR_HgEX3X7o3B6VSdp7gED0FbJbR0YLSDZ7t7ffnKPRYLFLy7z4dvkhLjnJGezHwjrTk_-QYNH4Ss1ksPk1bHbxBYPQU2OHG1L_JIDyHwlP8ddziPQjAhbeTXU1YyIEwPGh9PAzLYJMeN91ytyQkWSeNsixuROQzKaFFnE81xSAwZUerdCufnef63d3cqM1-Iuxbz7ymUhdE1oceTeclv0x1tr9hRsg',
    seoTitle: 'Cách Bảo Quản Nước Hoa Chiết 10ml Chuẩn Atelier: Không Bay Hương',
    metaDescription:
      'Khám phá quy chuẩn bảo quản lọ chiết nước hoa Niche từ các Sommelier hàng đầu: nhiệt độ phòng tối ưu 18-22°C, phòng chống oxy hóa vòi xịt...',
    focusKeyword: 'bảo quản nước hoa chiết',
    linkedProduct: {
      name: 'Lọ Chiết Thủy Tinh Hổ Phách 10ml',
      price: '45.000₫',
      stock: 'Sẵn 2,400 vỏ tại salon',
      image:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuB5aQhGvBg1FYR6KqmVJoFry2vJdYBZWcl6FhqWbN0nN5hf8BGoLcFjE2nPAf9f1O4XLlth3VHEosR1elTiWudlo7s_u8hxAMKSXvguD1RQ7mgZWqEIicfOubisIqi1rQGcakCuIn2OlyQezp9ezv3Pm3w5MSRzoCzFfAZtwED14kB-jViSZV92a4TRs8DmT4dF5tZL6OVqd6ShD8zUUDApDRlUGRcw2pAeqefQFTPqbg9RbEXxtRAexg',
    },
  },
  {
    id: 'art-2',
    index: '02',
    title: 'Phân biệt Baccarat Rouge 540 Thật và Giả chi tiết từng chi tiết flacon',
    slug: '/blog/phan-biet-that-gia-baccarat-rouge-540',
    category: 'Phân Biệt Thật / Giả',
    author: 'Ngọc Trâm',
    authorRole: 'Senior Sommelier',
    attachedDecant: 'MFK 540 (10ml)',
    views: 22890,
    viewsGrowth: 'Top 1 SERP',
    status: 'published',
    statusLabel: 'Đã Xuất Bản',
    updatedAt: '2 ngày trước',
    seoScore: 98,
    coverImage:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAuHV93UBMBbqgiYONpMTlwCCm6Q-n3P0ru72_sUMIUDYaQ-jwlXJL9yvKkxZHo-DrAD5KgfKEfIkt5JOb0V4c74aUJJm8AJGnlcQ-lkRPCQErsYj4kYKuJl2WWF4LXXmjnRuwTG6kZQJoDBLSJQ2eH0XdJlxKVb9KBg3IbEGkSn7lmkPtWuOSNcmeUMzs7lrnmY9ONQMO4DztFPHmfL8aQ2D7XqZpmD35eO_-TqApDsesyQkgeAR6TTQ',
    seoTitle: 'Phân Biệt Nước Hoa Baccarat Rouge 540 Thật / Giả Chuẩn Từng Chi Tiết',
    metaDescription:
      'Hướng dẫn thẩm định chai Baccarat Rouge 540 MFK: kiểm tra vòi phun vi hạt sương, tem niêm phong sáp đỏ và batch code laser đáy chai...',
    focusKeyword: 'phân biệt baccarat rouge 540',
  },
  {
    id: 'art-3',
    index: '03',
    title: 'Nghệ thuật xịt nước hoa: 5 vị trí mạch máu tỏa hương quyến rũ trên 12 giờ',
    slug: '/blog/nghe-thuat-xit-nuoc-hoa-5-vi-tri-mach-mau',
    category: 'Phong Cách Sống',
    author: 'Khắc Tuấn',
    authorRole: 'Lead Sommelier',
    views: 14500,
    viewsGrowth: '+24%',
    status: 'published',
    statusLabel: 'Đã Xuất Bản',
    updatedAt: '5 ngày trước',
    seoScore: 92,
    coverImage:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDXn-e070k12K6d27aYF-R-j3l1bE5gKekN3Y_Qf1sE-D_L4C4uT_n038D1n7M',
    seoTitle: 'Nghệ Thuật Xịt Nước Hoa Giữ Mùi Trên 12 Giờ | Cẩm Nang Authentic',
    metaDescription:
      'Bí quyết định vị điểm xịt nước hoa: sau gáy, cổ tay, hõm ngực giúp khuếch tán nốt hương tự nhiên theo thân nhiệt.',
    focusKeyword: 'cách xịt nước hoa giữ mùi lâu',
  },
];

@Component({
  selector: 'app-admin-blog-cms',
  imports: [CommonModule, FormsModule, RouterLink, PaginationComponent],
  templateUrl: './blog-cms.component.html',
  styleUrl: './blog-cms.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BlogCmsComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly destroyRef = inject(DestroyRef);

  // Danh sách bài viết Atelier Journal CMS (kết nối trực tiếp API MongoDB)
  readonly articles = signal<ArticleCmsItem[]>(FALLBACK_CMS_ARTICLES);

  ngOnInit(): void {
    this.apiService
      .fetchArticles()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((list) => {
        if (list && list.length > 0) {
          const mapped = list.map((a, i) => this.mapToCmsItem(a, i));
          this.articles.set(mapped);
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
      author: a.author || 'Authentic Sommelier',
      authorRole: 'Senior Sommelier',
      attachedDecant: '10ml Decant Privé',
      views: a.views || 100,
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
      metaDescription:
        'Khám phá quy chuẩn bảo quản lọ chiết nước hoa Niche từ các Sommelier hàng đầu: nhiệt độ phòng tối ưu 18-22°C, phòng chống oxy hóa vòi xịt...',
      focusKeyword: 'bảo quản nước hoa chiết',
      linkedProduct: {
        name: 'Lọ Chiết Thủy Tinh Hổ Phách 10ml',
        price: '45.000₫',
        stock: 'Sẵn 2,400 vỏ tại salon',
        image:
          'https://lh3.googleusercontent.com/aida-public/AB6AXuB5aQhGvBg1FYR6KqmVJoFry2vJdYBZWcl6FhqWbN0nN5hf8BGoLcFjE2nPAf9f1O4XLlth3VHEosR1elTiWudlo7s_u8hxAMKSXvguD1RQ7mgZWqEIicfOubisIqi1rQGcakCuIn2OlyQezp9ezv3Pm3w5MSRzoCzFfAZtwED14kB-jViSZV92a4TRs8DmT4dF5tZL6OVqd6ShD8zUUDApDRlUGRcw2pAeqefQFTPqbg9RbEXxtRAexg',
      },
    },
    {
      id: 'art-2',
      index: '02',
      title: 'Phân biệt Baccarat Rouge 540 Thật và Giả chi tiết từng chi tiết flacon',
      slug: '/blog/phan-biet-that-gia-baccarat-rouge-540',
      category: 'Phân Biệt Thật / Giả',
      author: 'Ngọc Trâm',
      authorRole: 'Senior Sommelier',
      attachedDecant: 'MFK 540 (10ml)',
      views: 22890,
      viewsGrowth: 'Top 1 SERP',
      status: 'published',
      statusLabel: 'Đã Xuất Bản',
      updatedAt: '2 ngày trước',
      seoScore: 98,
      coverImage:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuAuHV93UBMBbqgiYONpMTlwCCm6Q-n3P0ru72_sUMIUDYaQ-jwlXJL9yvKkxZHo-DrAD5KgfKEfIkt5JOb0V4c74aUJJm8AJGnlcQ-lkRPCQErsYj4kYKuJl2WWF4LXXmjnRuwTG6kZQJoDBLSJQ2eH0XdJlxKVb9KBg3IbEGkSn7lmkPtWuOSNcmeUMzs7lrnmY9ONQMO4DztFPHmfL8aQ2D7XqZpmD35eO_-TqApDsesyQkgeAR6TTQ',
      seoTitle: 'Phân Biệt Nước Hoa Baccarat Rouge 540 Thật / Giả Chuẩn Từng Chi Tiết',
      metaDescription:
        'Hướng dẫn soi mã batch code, vòi xịt chống bay hơi và tem chống hàng giả của flacon Maison Francis Kurkdjian Baccarat 540...',
      focusKeyword: 'phân biệt baccarat rouge 540 thật giả',
      linkedProduct: {
        name: 'Ống Chiết Baccarat 540 Extrait 10ml',
        price: '920.000₫',
        stock: 'Sẵn 42 chai tại phòng lab',
        image:
          'https://lh3.googleusercontent.com/aida-public/AB6AXuAuHV93UBMBbqgiYONpMTlwCCm6Q-n3P0ru72_sUMIUDYaQ-jwlXJL9yvKkxZHo-DrAD5KgfKEfIkt5JOb0V4c74aUJJm8AJGnlcQ-lkRPCQErsYj4kYKuJl2WWF4LXXmjnRuwTG6kZQJoDBLSJQ2eH0XdJlxKVb9KBg3IbEGkSn7lmkPtWuOSNcmeUMzs7lrnmY9ONQMO4DztFPHmfL8aQ2D7XqZpmD35eO_-TqApDsesyQkgeAR6TTQ',
      },
    },
    {
      id: 'art-3',
      index: '03',
      title: 'Top 5 mùi hương Tobacco & Vani quyến rũ nhất mùa thu đông cho quý ông & quý cô',
      slug: '/blog/top-5-huong-tobacco-vani-mua-dong',
      category: 'Review Niche',
      author: 'Trần Khắc Tuấn',
      authorRole: 'Lead Sommelier',
      attachedDecant: 'Set 5 Lọ Chiết',
      views: 6940,
      viewsGrowth: '+310 clicks',
      status: 'published',
      statusLabel: 'Đã Xuất Bản',
      updatedAt: '5 ngày trước',
      seoScore: 91,
      coverImage:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuAHfvUgb1An86bI5PG4vSyMS0zsTNRXPLDNlFvfP57nedzbzp31L22Jh_OM1N6TM64UD2bxQV73a5-IXhxEDDtC-483VJNOyozrRaeHAGcBV5o2VsbPq8qbmJJXCHT-nyKQMa0Ls391SQKgZYNJNke5A57jD8yu10KShM7ruqTowG8f-zX78mQeFDUE_8mw6_l1MoroZUd3vrvg5ur7xciXM6QKgx5gtG0B87H4FynGgjucRZgy16Hhew',
      seoTitle: 'Top 5 Mùi Hương Thuốc Lá & Vani Quyến Rũ Mùa Đông Tuyển Chọn',
      metaDescription:
        'Tổng hợp 5 sáng tạo nước hoa niche mùi thuốc lá quyện vani ngọt ấm nồng nàn: Tom Ford Tobacco Vanille, Kilian Angels Share...',
      focusKeyword: 'nước hoa thuốc lá vani',
      linkedProduct: {
        name: 'Hộp Discovery Set 5 Mùi Thuốc Lá',
        price: '1.450.000₫',
        stock: 'Còn 18 hộp',
        image:
          'https://lh3.googleusercontent.com/aida-public/AB6AXuAHfvUgb1An86bI5PG4vSyMS0zsTNRXPLDNlFvfP57nedzbzp31L22Jh_OM1N6TM64UD2bxQV73a5-IXhxEDDtC-483VJNOyozrRaeHAGcBV5o2VsbPq8qbmJJXCHT-nyKQMa0Ls391SQKgZYNJNke5A57jD8yu10KShM7ruqTowG8f-zX78mQeFDUE_8mw6_l1MoroZUd3vrvg5ur7xciXM6QKgx5gtG0B87H4FynGgjucRZgy16Hhew',
      },
    },
    {
      id: 'art-4',
      index: '04',
      title: 'Nghệ thuật phối hương Layering: Bí quyết kết hợp Gỗ Đàn Hương và Hoa Huệ Tây',
      slug: '/blog/nghe-thuat-phoi-huong-layering-dan-huong',
      category: 'Phối Hương Layering',
      author: 'Master Perfumer',
      authorRole: 'Atelier Guest',
      views: '--',
      status: 'draft',
      statusLabel: 'Bản Nháp',
      updatedAt: '3 giờ trước',
      seoScore: 78,
      seoTitle: 'Nghệ Thuật Phối Hương Layering Chuẩn Chuyên Gia',
      metaDescription: 'Cách kết hợp 2 nốt hương đối lập giữa Gỗ Đàn Hương và Hoa Huệ Tây tạo phong thái quý phái độc bản...',
      focusKeyword: 'nghệ thuật phối hương layering',
    },
  ]);

  // Bộ lọc
  readonly searchKeyword = signal<string>('');
  readonly selectedCategory = signal<string>('');
  readonly selectedStatus = signal<string>('');
  readonly selectedAuthor = signal<string>('');
  readonly activeQuickTag = signal<string | null>(null);

  // Bài viết đang chọn xem/sửa SEO ở cột phải
  readonly selectedArticleId = signal<string>('art-1');
  readonly selectedArticle = computed(() => {
    return this.articles().find((a) => a.id === this.selectedArticleId()) || this.articles()[0];
  });

  // Inputs SEO form
  readonly seoTitleInput = signal<string>('Cách Bảo Quản Nước Hoa Chiết 10ml Chuẩn Atelier: Không Bay Hương');
  readonly metaDescInput = signal<string>(
    'Khám phá quy chuẩn bảo quản lọ chiết nước hoa Niche từ các Sommelier hàng đầu: nhiệt độ phòng tối ưu 18-22°C, phòng chống oxy hóa vòi xịt...'
  );
  readonly focusKeywordInput = signal<string>('bảo quản nước hoa chiết');

  // Modal / Drawer Viết bài mới
  readonly isDrawerOpen = signal<boolean>(false);
  readonly newTitle = signal<string>('');
  readonly newCategory = signal<string>('Nghệ thuật phối hương Layering');
  readonly newAuthor = signal<string>('Ngọc Trâm (Senior Sommelier)');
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
      if (auth === 'tuan') matchAuth = item.author.includes('Tuấn');
      else if (auth === 'tram') matchAuth = item.author.includes('Trâm');
      else if (auth === 'master') matchAuth = item.author.includes('Master');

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
    this.closeEditorDrawer();
    this.showToast(`Đã lưu bản nháp ấn phẩm "${title}" thành công!`);
  }

  saveSeoConfig(): void {
    const artId = this.selectedArticleId();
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
