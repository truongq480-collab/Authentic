/**
 * @file barcode-listener.directive.ts
 * @description Directive lắng nghe luồng quét từ phần cứng máy quét mã vạch (Barcode Scanner).
 *
 * NGUYÊN LÝ HOẠT ĐỘNG:
 * Máy quét mã vạch (USB / Bluetooth) hoạt động như bàn phím ảo (Keyboard Wedge).
 * Khi quét tem mã vạch (Ví dụ: 'MFK-BR540-EXT-10ML'), máy quét bắn chuỗi ký tự
 * với tốc độ cực nhanh (< 50ms giữa các phím) và kết thúc bằng phím 'Enter'.
 *
 * TÍNH NĂNG CHẾ ĐỘ KÉP (HYBRID):
 * 1. Lắng nghe toàn cục trên toàn màn hình POS: Thu ngân chỉ cần cầm súng quét,
 *    không cần nhấp chuột vào ô tìm kiếm.
 * 2. Tự động nhận diện phân biệt giữa người gõ tay thông thường và máy quét tốc độ cao.
 * 3. Hỗ trợ gắn trực tiếp vào một ô input cụ thể nếu muốn quét cục bộ.
 */

import { Directive, inject, PLATFORM_ID, input, output } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

@Directive({
  selector: '[appBarcodeListener]',
  host: {
    '(window:keydown)': 'onWindowKeyDown($event)',
  },
})
export class BarcodeListenerDirective {
  private readonly platformId = inject(PLATFORM_ID);

  /** Kích hoạt chế độ bắt mã vạch toàn cục (Mặc định: true trên màn hình POS) */
  readonly isGlobal = input<boolean>(true);

  /** Thời gian tối đa cho phép giữa 2 ký tự liên tiếp của máy quét (ms) - Mặc định: 50ms */
  readonly maxIntervalMs = input<number>(60);

  /** Độ dài tối thiểu của chuỗi mã vạch hợp lệ (Mặc định: 3 ký tự) */
  readonly minBarcodeLength = input<number>(3);

  /** Sự kiện phát ra chuỗi mã vạch quét được (Ví dụ: 'MFK-BR540-EXT-10ML') */
  readonly barcodeScanned = output<string>();

  /** Bộ nhớ đệm lưu trữ các ký tự đang được bắn từ súng quét */
  private charBuffer: string[] = [];

  /** Mốc thời gian của phím vừa được nhấn gần nhất */
  private lastKeyTime: number = 0;

  /**
   * Xử lý sự kiện nhấn phím từ bàn phím hoặc súng quét mã vạch
   */
  onWindowKeyDown(event: KeyboardEvent): void {
    if (!isPlatformBrowser(this.platformId) || !this.isGlobal()) {
      return;
    }

    const currentTime = Date.now();
    const timeDiff = currentTime - this.lastKeyTime;

    // Nếu thời gian giữa 2 lần nhấn phím > maxIntervalMs (người gõ tay chậm rãi), reset bộ đệm
    if (this.lastKeyTime > 0 && timeDiff > this.maxIntervalMs()) {
      this.charBuffer = [];
    }

    this.lastKeyTime = currentTime;

    // Phím 'Enter' đánh dấu kết thúc chuỗi quét của máy quét mã vạch
    if (event.key === 'Enter') {
      if (this.charBuffer.length >= this.minBarcodeLength()) {
        const fullBarcode = this.charBuffer.join('').trim();

        // Ngăn chặn hành vi submit form mặc định của phím Enter khi quét mã
        event.preventDefault();
        event.stopPropagation();

        // Phát sự kiện mã vạch quét được
        this.barcodeScanned.emit(fullBarcode);

        // Reset bộ đệm sau khi quét thành công
        this.charBuffer = [];
      }
      return;
    }

    // Chỉ thu thập các ký tự hiển thị được (bỏ qua Shift, Control, Alt, v.v.)
    if (event.key.length === 1) {
      this.charBuffer.push(event.key);
    }
  }
}
