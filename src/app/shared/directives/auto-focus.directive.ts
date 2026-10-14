/**
 * @file auto-focus.directive.ts
 * @description Directive tự động focus vào ô nhập liệu khi mở modal hoặc trang POS.
 * Tương thích hoàn hảo với Angular SSR nhờ kiểm tra Platform Browser.
 */

import { Directive, ElementRef, inject, PLATFORM_ID, AfterViewInit, input } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

@Directive({
  selector: '[appAutoFocus]',
})
export class AutoFocusDirective implements AfterViewInit {
  private readonly elementRef = inject(ElementRef);
  private readonly platformId = inject(PLATFORM_ID);

  /** Độ trễ trước khi focus (ms) - Hữu ích khi modal cần hiệu ứng mở mượt mà */
  readonly focusDelay = input<number>(50);

  ngAfterViewInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      setTimeout(() => {
        const element = this.elementRef.nativeElement;
        if (element && typeof element.focus === 'function') {
          element.focus();
        }
      }, this.focusDelay());
    }
  }
}
