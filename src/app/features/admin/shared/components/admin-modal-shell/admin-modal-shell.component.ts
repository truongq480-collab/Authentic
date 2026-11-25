/**
 * @file admin-modal-shell.component.ts
 * @description Presentational Modal Shell chuẩn WCAG AA (Escape to close, aria-modal, aria-labelledby).
 */

import { Component, ChangeDetectionStrategy, input, output } from '@angular/core';

@Component({
  selector: 'app-admin-modal-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onEscape()',
  },
  template: `
    @if (open()) {
      <div class="adm-modal-backdrop" (click)="closed.emit()">
        <div
          class="adm-modal"
          role="dialog"
          aria-modal="true"
          [attr.aria-labelledby]="titleId()"
          [style.max-width]="maxWidth()"
          (click)="$event.stopPropagation()"
        >
          <header class="adm-modal__header">
            <h2 class="adm-modal__title" [id]="titleId()">{{ title() }}</h2>
            <button
              type="button"
              class="adm-modal__close"
              (click)="closed.emit()"
              aria-label="Đóng hộp thoại"
            >
              <span class="material-symbols-outlined" aria-hidden="true">close</span>
            </button>
          </header>

          <div class="adm-modal__body">
            <ng-content />
          </div>

          <ng-content select="[modal-footer]" />
        </div>
      </div>
    }
  `,
})
export class AdminModalShellComponent {
  readonly open = input.required<boolean>();
  readonly title = input.required<string>();
  readonly titleId = input<string>('adm-modal-title');
  readonly maxWidth = input<string>('640px');
  readonly closed = output<void>();

  onEscape(): void {
    if (this.open()) {
      this.closed.emit();
    }
  }
}
