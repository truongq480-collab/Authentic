import { Component, ChangeDetectionStrategy, input, output } from '@angular/core';

@Component({
  selector: 'app-confirm-dialog',
  templateUrl: './confirm-dialog.component.html',
  styleUrl: './confirm-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDialogComponent {
  /** Trạng thái mở / đóng của dialog */
  readonly isOpen = input<boolean>(false);

  /** Tiêu đề popup */
  readonly title = input<string>('Xác nhận thao tác');

  /** Nội dung thông báo */
  readonly message = input<string>('Bạn có chắc chắn muốn thực hiện hành động này không?');

  /** Nhãn nút xác nhận */
  readonly confirmText = input<string>('Xác nhận');

  /** Nhãn nút hủy */
  readonly cancelText = input<string>('Hủy bỏ');

  /** Biến thể màu sắc của nút xác nhận: 'danger' | 'warning' | 'primary' */
  readonly variant = input<'danger' | 'warning' | 'primary'>('primary');

  /** Sự kiện người dùng nhấn Xác nhận */
  readonly confirmed = output<void>();

  /** Sự kiện người dùng nhấn Hủy hoặc đóng popup */
  readonly cancelled = output<void>();

  onConfirm(): void {
    this.confirmed.emit();
  }

  onCancel(): void {
    this.cancelled.emit();
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.onCancel();
    }
  }
}
