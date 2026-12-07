/**
 * @file searchable-select.component.ts
 * @description Dropdown chọn có khung tìm kiếm không dấu tiếng Việt, dùng chung cho Tỉnh/Thành phố & Phường/Xã.
 */

import {
  Component,
  ChangeDetectionStrategy,
  ElementRef,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';

export interface SearchableSelectOption {
  value: string;
  label: string;
}

@Component({
  selector: 'app-searchable-select',
  template: `
    <div class="ss-wrap">
      <button
        type="button"
        class="ss-trigger"
        [attr.id]="inputId() || null"
        [attr.aria-expanded]="isOpen()"
        [attr.aria-label]="ariaLabel() || placeholder()"
        (click)="toggleOpen($event)">
        <span class="ss-trigger__text" [class.ss-trigger__text--placeholder]="!selectedLabel()">
          {{ selectedLabel() || placeholder() }}
        </span>
        <span class="material-symbols-outlined ss-trigger__icon" aria-hidden="true">
          {{ isOpen() ? 'expand_less' : 'expand_more' }}
        </span>
      </button>

      @if (isOpen()) {
        <div class="ss-dropdown" (click)="$event.stopPropagation()">
          <div class="ss-search-box">
            <span class="material-symbols-outlined ss-search-box__icon" aria-hidden="true">search</span>
            <input
              #searchInput
              type="text"
              class="ss-search-box__input"
              [value]="query()"
              (input)="query.set($any($event.target).value)"
              [placeholder]="searchPlaceholder()"
              autocomplete="off" />
            @if (query()) {
              <button
                type="button"
                class="ss-search-box__clear"
                aria-label="Xóa từ khóa"
                (click)="query.set('')">
                <span class="material-symbols-outlined" aria-hidden="true">close</span>
              </button>
            }
          </div>

          <div class="ss-list" role="listbox">
            @for (opt of filteredOptions(); track opt.value) {
              <button
                type="button"
                role="option"
                class="ss-option"
                [class.ss-option--active]="opt.value === value()"
                [attr.aria-selected]="opt.value === value()"
                (click)="selectOption(opt)">
                <span>{{ opt.label }}</span>
                @if (opt.value === value()) {
                  <span class="material-symbols-outlined ss-option__check" aria-hidden="true">check</span>
                }
              </button>
            } @empty {
              <div class="ss-empty">Không tìm thấy kết quả phù hợp</div>
            }
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    :host {
      display: block;
      position: relative;
    }

    .ss-wrap {
      position: relative;
      width: 100%;
    }

    .ss-trigger {
      width: 100%;
      height: 42px;
      padding: 0 12px;
      background-color: #ffffff;
      border: 1px solid #d9d1c7;
      border-radius: 3px;
      color: #161412;
      font-size: 13.5px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      cursor: pointer;
      text-align: left;
      transition: border-color 0.15s ease;

      &:hover {
        border-color: #8f6b32;
      }

      &:focus-visible {
        outline: 2px solid #8f6b32;
        outline-offset: -1px;
        border-color: #8f6b32;
      }

      &__text {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        flex: 1;
        min-width: 0;

        &--placeholder {
          color: #8a7f72;
        }
      }

      &__icon {
        font-size: 18px;
        color: #6b6156;
        flex-shrink: 0;
      }
    }

    .ss-dropdown {
      position: absolute;
      top: calc(100% + 4px);
      left: 0;
      right: 0;
      z-index: 1300;
      background-color: #ffffff;
      border: 1px solid #d9d1c7;
      border-radius: 4px;
      box-shadow: 0 12px 28px rgba(20, 18, 16, 0.16);
      overflow: hidden;
    }

    .ss-search-box {
      position: relative;
      display: flex;
      align-items: center;
      padding: 8px;
      border-bottom: 1px solid #eee8e0;
      background-color: #faf7f2;

      &__icon {
        position: absolute;
        left: 16px;
        font-size: 16px;
        color: #8f6b32;
        pointer-events: none;
      }

      &__input {
        width: 100%;
        height: 34px;
        padding: 0 28px 0 30px;
        border: 1px solid #d9d1c7;
        border-radius: 3px;
        background-color: #ffffff;
        color: #161412;
        font-size: 13px;

        &:focus-visible {
          outline: 2px solid #8f6b32;
          outline-offset: -1px;
        }
      }

      &__clear {
        position: absolute;
        right: 14px;
        background: transparent;
        border: none;
        color: #6b6156;
        cursor: pointer;
        display: inline-flex;
        padding: 2px;

        .material-symbols-outlined {
          font-size: 15px;
        }
      }
    }

    .ss-list {
      max-height: 220px;
      overflow-y: auto;
      padding: 4px;
      scrollbar-width: thin;
    }

    .ss-option {
      width: 100%;
      padding: 8px 10px;
      background: transparent;
      border: none;
      border-radius: 3px;
      color: #161412;
      font-size: 13px;
      text-align: left;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      cursor: pointer;

      &:hover {
        background-color: #f5efe6;
      }

      &--active {
        background-color: #f3eadc;
        color: #704f1e;
        font-weight: 600;
      }

      &__check {
        font-size: 16px;
        color: #8f6b32;
        flex-shrink: 0;
      }
    }

    .ss-empty {
      padding: 16px 12px;
      text-align: center;
      font-size: 12.5px;
      color: #8a7f72;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'onDocumentClick($event)',
  },
})
export class SearchableSelectComponent {
  private readonly hostEl = inject(ElementRef<HTMLElement>);
  readonly searchInputRef = viewChild<ElementRef<HTMLInputElement>>('searchInput');

  readonly options = input<SearchableSelectOption[]>([]);
  readonly value = input<string>('');
  readonly placeholder = input<string>('Chọn...');
  readonly searchPlaceholder = input<string>('Tìm kiếm...');
  readonly inputId = input<string>('');
  readonly ariaLabel = input<string>('');

  readonly valueChange = output<string>();

  readonly isOpen = signal<boolean>(false);
  readonly query = signal<string>('');

  readonly selectedLabel = computed<string>(() => {
    const cur = this.value();
    const match = this.options().find((o) => o.value === cur);
    return match ? match.label : cur;
  });

  readonly filteredOptions = computed<SearchableSelectOption[]>(() => {
    const q = this.normalizeText(this.query());
    const opts = this.options();
    if (!q) return opts;
    return opts.filter((o) => this.normalizeText(o.label).includes(q));
  });

  toggleOpen(event: MouseEvent): void {
    event.stopPropagation();
    const next = !this.isOpen();
    this.isOpen.set(next);
    if (next) {
      this.query.set('');
      setTimeout(() => this.searchInputRef()?.nativeElement.focus(), 0);
    }
  }

  selectOption(opt: SearchableSelectOption): void {
    this.valueChange.emit(opt.value);
    this.isOpen.set(false);
    this.query.set('');
  }

  onDocumentClick(event: MouseEvent): void {
    if (!this.isOpen()) return;
    if (!this.hostEl.nativeElement.contains(event.target as Node)) {
      this.isOpen.set(false);
    }
  }

  private normalizeText(str: string): string {
    return (str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase()
      .trim();
  }
}
