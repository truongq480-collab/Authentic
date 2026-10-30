/**
 * @file barcode.service.ts
 * @description Service lắng nghe súng quét mã vạch Barcode phần cứng (HID Scanner)
 * tốc độ cao toàn cục và giải mã tìm sản phẩm & biến thể dung tích tương ứng.
 */

import { Injectable, inject, signal, PLATFORM_ID, OnDestroy } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Subject, Observable } from 'rxjs';
import { ApiService } from './api.service';
import { MOCK_PERFUMES } from '../../mock-data/perfumes.mock';
import { Product, PerfumeVariant } from '../models/product.model';

export interface BarcodeMatch {
  product: Product;
  variant: PerfumeVariant;
}

@Injectable({
  providedIn: 'root',
})
export class BarcodeService implements OnDestroy {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly apiService = inject(ApiService);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  private readonly barcodeSubject = new Subject<string>();

  /** Observable phát mã vạch sau mỗi lần quét thành công */
  readonly barcodeScanned$: Observable<string> = this.barcodeSubject.asObservable();

  /** Signal lưu mã vạch vừa được quét gần nhất */
  readonly lastScannedBarcode = signal<string | null>(null);

  /** Cờ bật/tắt bộ lắng nghe toàn cục (mặc định bật khi ở màn hình POS) */
  readonly isGlobalListenerActive = signal<boolean>(true);

  private buffer: string = '';
  private lastKeyTime: number = 0;
  private readonly maxKeystrokeGapMs: number = 60; // Súng quét bấm liên tục dưới 50ms/ký tự
  private keydownListener: ((event: KeyboardEvent) => void) | null = null;

  constructor() {
    if (this.isBrowser) {
      this.initGlobalListener();
    }
  }

  ngOnDestroy(): void {
    if (this.isBrowser && this.keydownListener) {
      window.removeEventListener('keydown', this.keydownListener);
    }
  }

  /**
   * Bật hoặc tắt trình nghe toàn cục
   */
  setGlobalActive(active: boolean): void {
    this.isGlobalListenerActive.set(active);
  }

  /**
   * Tìm kiếm sản phẩm và biến thể dung tích khớp với mã vạch Barcode
   */
  findMatchByBarcode(barcode: string): BarcodeMatch | undefined {
    const cleanCode = barcode.trim().toUpperCase();
    const liveProducts = this.apiService.products();
    const candidateList = liveProducts.length > 0 ? liveProducts : MOCK_PERFUMES;

    for (const perfume of candidateList) {
      const matchedVariant = perfume.variants.find(
        (v) => v.barcode.toUpperCase() === cleanCode
      );

      if (matchedVariant) {
        return {
          product: perfume,
          variant: matchedVariant,
        };
      }
    }

    if (liveProducts.length > 0) {
      for (const perfume of MOCK_PERFUMES) {
        const matchedVariant = perfume.variants.find(
          (v) => v.barcode.toUpperCase() === cleanCode
        );

        if (matchedVariant) {
          return {
            product: perfume,
            variant: matchedVariant,
          };
        }
      }
    }

    return undefined;
  }

  /**
   * Xử lý thủ công mã vạch (ví dụ từ ô input tìm kiếm ấn Enter)
   */
  processBarcodeManually(barcode: string): BarcodeMatch | undefined {
    const clean = barcode.trim();
    if (!clean) return undefined;

    this.lastScannedBarcode.set(clean);
    this.barcodeSubject.next(clean);
    return this.findMatchByBarcode(clean);
  }

  private initGlobalListener(): void {
    this.keydownListener = (event: KeyboardEvent) => {
      if (!this.isGlobalListenerActive()) {
        return;
      }

      // Bỏ qua nếu người dùng đang gõ văn bản thông thường trong input/textarea khác
      const target = event.target as HTMLElement | null;
      const isInput = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');

      const currentTime = Date.now();

      // Nếu phím Enter được ấn
      if (event.key === 'Enter') {
        if (this.buffer.length >= 3) {
          const barcode = this.buffer;
          this.buffer = '';
          this.lastScannedBarcode.set(barcode);
          this.barcodeSubject.next(barcode);

          // Ngăn form submit ngoài ý muốn khi súng quét bắn Enter
          if (!isInput) {
            event.preventDefault();
          }
        }
        return;
      }

      // Chỉ thu thập các ký tự có thể in (chữ, số, gạch nối)
      if (event.key.length === 1) {
        // Nếu khoảng cách giữa 2 phím quá lâu (>60ms), đó là người dùng gõ tay -> reset bộ đệm
        if (currentTime - this.lastKeyTime > this.maxKeystrokeGapMs) {
          this.buffer = '';
        }

        this.buffer += event.key;
        this.lastKeyTime = currentTime;
      }
    };

    window.addEventListener('keydown', this.keydownListener, { passive: false });
  }
}
