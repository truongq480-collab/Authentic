/**
 * @file blog-cms.component.ts
 * @description Hệ Thống Quản Lý Nội Dung Bài Viết & Kiến Thức Mùi Hương (Admin Blog CMS).
 */

import { Component, ChangeDetectionStrategy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

export interface ArticleItem {
  id: string;
  title: string;
  category: string;
  author: string;
  publishDate: string;
  views: number;
  status: 'published' | 'draft';
  coverImage: string;
}

@Component({
  selector: 'app-admin-blog-cms',
  imports: [CommonModule, FormsModule],
  templateUrl: './blog-cms.component.html',
  styleUrl: './blog-cms.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BlogCmsComponent {
  readonly toastMessage = signal<string | null>(null);

  readonly articles = signal<ArticleItem[]>([
    {
      id: 'art-1',
      title: 'Nghệ Thuật Chiết Rút Áp Suất Chân Không: Bảo Toàn Trọn Vẹn 3 Tầng Hương',
      category: 'Kỹ Thuật Phòng Lab',
      author: 'Jean-Paul Vũ',
      publishDate: '15/05/2025',
      views: 3420,
      status: 'published',
      coverImage: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDYEa1Iw0RElNp2ZlzrnhWy5yClQI1e-4UWhCX14iaT-RrtvZRfKXB3o5Jk22UrsYMxdJAso-Q-94Y8GOUg2juacTScyWnT7wLQdDHwe0ItskE7OhC7kQUABQrX5EUgtl1svHHC0SFq-KzZ4In7TY5TCM6OiFqoWA0qj5pdMZ6lEslElpHz4IHDR9o3tTaVZ5Rb4603i_WzJ0knAZmvv-NPT2YXnIYb2fO0oCNZcxDiWfMZfwQ-S9dq1Q',
    },
    {
      id: 'art-2',
      title: 'Bí Quyết Phối Tầng (Scent Layering): Khi Santal 33 Gặp Gỡ Lost Cherry',
      category: 'Nghệ Thuật Thưởng Lãm',
      author: 'Clara Nguyễn',
      publishDate: '02/05/2025',
      views: 5180,
      status: 'published',
      coverImage: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDMcD_OIYAKxaTIOpaadKfVh04G-GEeiu1Qo3RtgL3rIDO0Z_OsvFzGyS9l4V2rSdFrCJGnDERNmHe8qDn3bb8l4C64hS7j1UvOO42m625dl5MCyUsvUKJmLJ89vrBFJAetmPdRkmbqph012lXlRU7vZ1VNo-NYUTukaaiKh9MOO5otzpyXOOrTlX7xzm81Q8eeBGyptfh5EsrOGYrLkLpeMQoZ0yK82DaMDDNzisQ8icDXbJGKSty0Aw',
    },
    {
      id: 'art-3',
      title: 'Hành Trình Chưng Cất Tinh Dầu Hoa Hồng May Rose Tại Thủ Phủ Grasse',
      category: 'Nhật Ký Chế Tác',
      author: 'Trần Khắc Tuấn',
      publishDate: '20/04/2025',
      views: 1890,
      status: 'published',
      coverImage: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCrzFBxSsHtpUhFdZvxP6V_nw5mbRmv3FWxpQzCG4Y4BsMo_U3VnRaplK8l5WmyAVvQdfVmGU5mFpgtr_bXhmNeyNXTtGJMoAxPq_B6ANLVmMA7nfAzQsXkCoyakM6qKhsW5k4fZHo6rPiMD9jwF0MiwuqLGE1xwv-Urfu1agKe9Rh6jM4Q9sv1kiyRzKlSasgONfQixRs2miG9ezPYP17L5PvMyHhWxhypedmnBpzBcE_S3RvF7JC3Rw',
    },
    {
      id: 'art-4',
      title: 'Phân Biệt Nước Hoa Niche Chính Hãng: Tem Bảo Hành & Batch Code',
      category: 'Hướng Dẫn Thượng Khách',
      author: 'Ban Biên Tập L\'Élixir',
      publishDate: '10/04/2025',
      views: 7420,
      status: 'published',
      coverImage: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBNfbZxsU1YucxoKhE_EpJ4Nz-rLznbxyREFD3qrCdY0Ks8c63w7h3RhrKxP8JKo01WBU71V1fokpTh7DYjXoKmIZ2vzRS46RmNHhIDJWBfQ8Mx7_jEVYtZ-yUjNq2xA_2R0ryIei9yFpggf9A1ZVbg29pO6Xv-H8c91-ww8DtTFioxPgJFJdiqyzR9t3oRhlXtWIwqiasZeIa-wT1heRKO6pVHtGDc4ZgZxxi2s8O8hFb5JfI7jUbJgA',
    },
  ]);

  toggleStatus(article: ArticleItem): void {
    const next = article.status === 'published' ? 'draft' : 'published';
    this.articles.update(list =>
      list.map(a => a.id === article.id ? { ...a, status: next } : a)
    );
    this.showToast(`Đã chuyển trạng thái bài viết sang "${next === 'published' ? 'Đã xuất bản' : 'Bản nháp'}"`);
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => this.toastMessage.set(null), 3000);
  }
}
