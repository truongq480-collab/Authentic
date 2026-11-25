/**
 * @file scroll-reveal.directive.ts
 * @description Progressive-enhancement 60fps scroll reveal directive.
 * - SSR-safe: không ẩn phần tử trên server hoặc khi người dùng bật prefers-reduced-motion.
 * - Chỉ kích hoạt 1 lần và tự động ngắt IntersectionObserver qua DestroyRef (0 memory leak).
 */

import {
  Directive,
  ElementRef,
  PLATFORM_ID,
  DestroyRef,
  afterNextRender,
  inject,
  input,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

@Directive({
  selector: '[appScrollReveal]',
})
export class ScrollRevealDirective {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);

  /** Độ trễ stagger tính bằng ms (khuyến nghị 0–160ms) */
  readonly appScrollRevealDelay = input<number>(0);

  constructor() {
    afterNextRender(() => {
      if (!isPlatformBrowser(this.platformId)) return;

      const node = this.el.nativeElement;
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      if (prefersReduced || typeof IntersectionObserver === 'undefined') {
        return;
      }

      const rect = node.getBoundingClientRect();
      // Nếu phần tử đã nằm trong hoặc trên vùng nhìn thấy lúc vừa mở trang -> giữ hiển thị ngay
      if (rect.top < window.innerHeight * 0.92) {
        return;
      }

      const delay = this.appScrollRevealDelay();
      if (delay > 0) {
        node.style.setProperty('--reveal-delay', `${delay}ms`);
      }

      node.classList.add('reveal-ready');

      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              node.classList.add('is-revealed');
              observer.disconnect();
              break;
            }
          }
        },
        { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
      );

      observer.observe(node);
      this.destroyRef.onDestroy(() => observer.disconnect());
    });
  }
}
