/**
 * @file pagination.component.ts
 * @description Thành phần phân trang chuẩn BEM dùng chung cho toàn bộ dự án AUTHENTIC.
 * Hỗ trợ hiển thị trang thông minh, tính toán dải chỉ số, và tương thích chặt chẽ với Angular Signals.
 */

import { Component, ChangeDetectionStrategy, input, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-pagination',
  imports: [CommonModule],
  templateUrl: './pagination.component.html',
  styleUrl: './pagination.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaginationComponent {
  /** Trang hiện tại (1-based index) */
  readonly currentPage = input<number>(1);

  /** Tổng số bản ghi dữ liệu */
  readonly totalItems = input<number>(0);

  /** Số bản ghi trên mỗi trang */
  readonly pageSize = input<number>(10);

  /** Có hiển thị dòng tóm tắt "Hiển thị 1 - 10 trên 100 bản ghi" hay không */
  readonly showSummary = input<boolean>(true);

  /** Sự kiện khi người dùng chọn chuyển trang */
  readonly pageChange = output<number>();

  /** Tổng số trang */
  readonly totalPages = computed<number>(() => {
    const total = this.totalItems();
    const size = Math.max(1, this.pageSize());
    return Math.max(1, Math.ceil(total / size));
  });

  /** Chỉ số bắt đầu của trang hiện tại */
  readonly startIndex = computed<number>(() => {
    if (this.totalItems() === 0) return 0;
    return (this.currentPage() - 1) * this.pageSize() + 1;
  });

  /** Chỉ số kết thúc của trang hiện tại */
  readonly endIndex = computed<number>(() => {
    return Math.min(this.currentPage() * this.pageSize(), this.totalItems());
  });

  /**
   * Danh sách các trang hiển thị (bao gồm dấu ba chấm '...' nếu quá nhiều trang)
   */
  readonly visiblePages = computed<(number | string)[]>(() => {
    const total = this.totalPages();
    const current = this.currentPage();

    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }

    const pages: (number | string)[] = [1];

    if (current > 3) {
      pages.push('...');
    }

    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }

    if (current < total - 2) {
      pages.push('...');
    }

    pages.push(total);
    return pages;
  });

  /**
   * Điều hướng đến một trang cụ thể
   */
  goToPage(page: number | string): void {
    if (typeof page !== 'number') return;
    if (page < 1 || page > this.totalPages() || page === this.currentPage()) return;
    this.pageChange.emit(page);
  }

  /**
   * Trang trước
   */
  prevPage(): void {
    if (this.currentPage() > 1) {
      this.goToPage(this.currentPage() - 1);
    }
  }

  /**
   * Trang sau
   */
  nextPage(): void {
    if (this.currentPage() < this.totalPages()) {
      this.goToPage(this.currentPage() + 1);
    }
  }
}
