import { Component, ChangeDetectionStrategy, input, computed } from '@angular/core';
import { DecimalPipe } from '@angular/common';

export interface StarState {
  index: number;
  type: 'full' | 'half' | 'empty';
}

@Component({
  selector: 'app-rating-stars',
  imports: [DecimalPipe],
  templateUrl: './rating-stars.component.html',
  styleUrl: './rating-stars.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RatingStarsComponent {
  /** Điểm đánh giá (ví dụ: 4.8 hoặc 5) */
  readonly rating = input<number>(5);

  /** Số sao tối đa */
  readonly maxStars = input<number>(5);

  /** Số lượng bài đánh giá (tùy chọn) */
  readonly reviewCount = input<number | undefined>(undefined);

  /** Hiển thị điểm số số học (ví dụ: 4.8) */
  readonly showScore = input<boolean>(true);

  /** Kích thước sao: 'sm' | 'md' | 'lg' */
  readonly size = input<'sm' | 'md' | 'lg'>('md');

  /** Danh sách trạng thái từng ngôi sao (nguyên, nửa, rỗng) */
  readonly stars = computed<StarState[]>(() => {
    const currentRating = Math.max(0, Math.min(this.maxStars(), this.rating()));
    const result: StarState[] = [];

    for (let i = 1; i <= this.maxStars(); i++) {
      if (currentRating >= i) {
        result.push({ index: i, type: 'full' });
      } else if (currentRating >= i - 0.5) {
        result.push({ index: i, type: 'half' });
      } else {
        result.push({ index: i, type: 'empty' });
      }
    }

    return result;
  });
}
