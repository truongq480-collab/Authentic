/**
 * @file checkout-qr-modal.component.ts
 * @description Presentational Modal Cổng Thanh Toán VietQR 24/7 tách khỏi CheckoutComponent (Container/Presentational).
 */

import { Component, ChangeDetectionStrategy, input, output } from '@angular/core';
import { CurrencyVndPipe } from '../../../../../shared/pipes/currency-vnd.pipe';

export interface CheckoutBankDetails {
  bankName: string;
  branch: string;
  accountNumber: string;
  accountHolder: string;
}

@Component({
  selector: 'app-checkout-qr-modal',
  imports: [CurrencyVndPipe],
  styleUrl: './checkout-qr-modal.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onEscape()',
  },
  template: `
    @if (open()) {
      <div class="checkout-modal-backdrop" (click)="closed.emit()">
        <div
          class="checkout-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="qrModalTitle"
          (click)="$event.stopPropagation()"
        >
          <header class="checkout-modal__header">
            <div class="checkout-modal__header-left">
              <span class="material-symbols-outlined checkout-modal__icon" aria-hidden="true">qr_code_scanner</span>
              <div>
                <h3 id="qrModalTitle" class="checkout-modal__title">Cổng Thanh Toán Chuyển Khoản 24/7 (VietQR)</h3>
                <p class="checkout-modal__subtitle">
                  Mã đơn hàng: <strong>{{ orderCode() }}</strong> &bull; Quét mã bằng bất kỳ App ngân hàng nào
                </p>
              </div>
            </div>
            <button type="button" class="checkout-modal__close-btn" (click)="closed.emit()" aria-label="Đóng cửa sổ">
              <span class="material-symbols-outlined" aria-hidden="true">close</span>
            </button>
          </header>

          <div class="checkout-modal__timer-bar">
            <div class="checkout-modal__timer-info">
              <span class="material-symbols-outlined" aria-hidden="true">schedule</span>
              <span>Đơn hàng đang chờ thanh toán &bull; Thời gian giữ chỗ nước hoa:</span>
            </div>
            <div class="checkout-modal__countdown">{{ formattedCountdown() }}</div>
          </div>

          <div class="checkout-modal__body">
            <div class="checkout-modal__qr-col">
              <div class="checkout-modal__qr-frame">
                <img [src]="vietQrUrl()" alt="Mã VietQR Chuyển Khoản" class="checkout-modal__qr-img" />
              </div>
              <div class="checkout-modal__status-pill">
                <span class="checkout-modal__pulse"></span>
                <span>Tự động kích hoạt sau khi nhận tiền</span>
              </div>
              <button type="button" class="checkout-modal__btn-download" (click)="downloadRequested.emit()">
                <span class="material-symbols-outlined" aria-hidden="true">download</span>
                <span>Lưu / Tải Mã QR Về Máy</span>
              </button>
            </div>

            <div class="checkout-modal__details-col">
              <div class="checkout-vietqr-row">
                <div class="checkout-vietqr-row__meta">
                  <span class="checkout-vietqr-row__label">Ngân Hàng Thụ Hưởng</span>
                  <strong class="checkout-vietqr-row__value">{{ bankDetails().bankName }}</strong>
                  <span class="checkout-vietqr-row__sub">{{ bankDetails().branch }}</span>
                </div>
              </div>

              <div class="checkout-vietqr-row">
                <div class="checkout-vietqr-row__meta">
                  <span class="checkout-vietqr-row__label">Số Tài Khoản (STK)</span>
                  <strong class="checkout-vietqr-row__value checkout-vietqr-row__value--highlight">
                    {{ bankDetails().accountNumber }}
                  </strong>
                </div>
                <button
                  type="button"
                  class="checkout-vietqr-row__btn-copy"
                  (click)="copyRequested.emit({ text: bankDetails().accountNumber, label: 'Số tài khoản' })"
                >
                  <span class="material-symbols-outlined" aria-hidden="true">content_copy</span>
                  <span>Sao Chép STK</span>
                </button>
              </div>

              <div class="checkout-vietqr-row">
                <div class="checkout-vietqr-row__meta">
                  <span class="checkout-vietqr-row__label">Chủ Tài Khoản</span>
                  <strong class="checkout-vietqr-row__value">{{ bankDetails().accountHolder }}</strong>
                </div>
              </div>

              <div class="checkout-vietqr-row">
                <div class="checkout-vietqr-row__meta">
                  <span class="checkout-vietqr-row__label">Số Tiền Chính Xác</span>
                  <strong class="checkout-vietqr-row__value checkout-vietqr-row__value--price">
                    {{ paidAmount() | currencyVnd }}
                  </strong>
                </div>
                <button
                  type="button"
                  class="checkout-vietqr-row__btn-copy"
                  (click)="copyRequested.emit({ text: paidAmount().toString(), label: 'Số tiền' })"
                >
                  <span class="material-symbols-outlined" aria-hidden="true">content_copy</span>
                  <span>Sao Chép Số Tiền</span>
                </button>
              </div>

              <div class="checkout-vietqr-row checkout-vietqr-row--memo">
                <div class="checkout-vietqr-row__meta">
                  <span class="checkout-vietqr-row__label">Nội Dung Chuyển Khoản (Bắt Buộc)</span>
                  <strong class="checkout-vietqr-row__value checkout-vietqr-row__value--code">{{ orderCode() }}</strong>
                </div>
                <button
                  type="button"
                  class="checkout-vietqr-row__btn-copy checkout-vietqr-row__btn-copy--primary"
                  (click)="copyRequested.emit({ text: orderCode(), label: 'Nội dung chuyển khoản' })"
                >
                  <span class="material-symbols-outlined" aria-hidden="true">content_copy</span>
                  <span>Sao Chép Cú Pháp</span>
                </button>
              </div>
            </div>
          </div>

          <footer class="checkout-modal__footer">
            <button
              type="button"
              class="checkout-modal__btn-confirm"
              [disabled]="isVerifyingPayment()"
              (click)="confirmRequested.emit()"
            >
              @if (isVerifyingPayment()) {
                <span class="checkout-modal__spinner"></span>
                <span>Đang Kiểm Tra Tín Hiệu Ngân Hàng...</span>
              } @else {
                <span class="material-symbols-outlined" aria-hidden="true">check_circle</span>
                <span>Tôi Đã Hoàn Tất Chuyển Khoản</span>
              }
            </button>

            <button type="button" class="checkout-modal__btn-later" (click)="payLaterRequested.emit()">
              <span>Để Tôi Chuyển Khoản Sau &rarr;</span>
            </button>
          </footer>
        </div>
      </div>
    }
  `,
})
export class CheckoutQrModalComponent {
  readonly open = input.required<boolean>();
  readonly orderCode = input.required<string>();
  readonly formattedCountdown = input.required<string>();
  readonly vietQrUrl = input.required<string>();
  readonly paidAmount = input.required<number>();
  readonly isVerifyingPayment = input<boolean>(false);
  readonly bankDetails = input.required<CheckoutBankDetails>();

  readonly closed = output<void>();
  readonly downloadRequested = output<void>();
  readonly copyRequested = output<{ text: string; label: string }>();
  readonly confirmRequested = output<void>();
  readonly payLaterRequested = output<void>();

  onEscape(): void {
    if (this.open()) this.closed.emit();
  }
}
