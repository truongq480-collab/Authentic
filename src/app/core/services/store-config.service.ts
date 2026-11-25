/**
 * @file store-config.service.ts
 * @description Service đơn nhất (singleton) quản lý cấu hình cửa hàng, tài khoản thụ hưởng VietQR/NAPAS247
 * và biểu phí vận chuyển — đồng bộ tức thì giữa Admin Settings, Checkout Online và Máy Thu Ngân POS.
 */

import { Injectable, signal, computed } from '@angular/core';
import {
  StoreOperationalConfig,
  STORE_CONFIG_STORAGE_KEY,
  DEFAULT_STORE_CONFIG,
  VIETQR_SUPPORTED_BANKS,
  VietQrBankOption,
} from '../models/store-config.model';

export interface BuildVietQrOptions {
  amount?: number;
  addInfo?: string;
  template?: 'compact' | 'compact2' | 'qr_only' | 'print';
  override?: Partial<
    Pick<
      StoreOperationalConfig,
      'bankBin' | 'bankAccountNumber' | 'bankAccountHolder'
    >
  >;
}

@Injectable({
  providedIn: 'root',
})
export class StoreConfigService {
  readonly supportedBanks = VIETQR_SUPPORTED_BANKS;
  readonly config = signal<StoreOperationalConfig>(this.loadFromStorage());

  /** Thông tin ngân hàng chuẩn NAPAS đang được cấu hình */
  readonly activeBank = computed<VietQrBankOption>(() => {
    const currentBin = this.config().bankBin;
    return (
      this.findBankByBin(currentBin) ?? VIETQR_SUPPORTED_BANKS[0]
    );
  });

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', (event: StorageEvent) => {
        if (event.key === STORE_CONFIG_STORAGE_KEY) {
          this.config.set(this.loadFromStorage());
        }
      });
    }
  }

  /**
   * Tra cứu thông tin ngân hàng theo mã BIN NAPAS
   */
  findBankByBin(bin: string): VietQrBankOption | undefined {
    const cleanBin = (bin || '').trim();
    return VIETQR_SUPPORTED_BANKS.find((bank) => bank.bin === cleanBin);
  }

  /**
   * Lưu cấu hình vận hành mới và đồng bộ tức thì tới Checkout & POS
   */
  updateConfig(next: StoreOperationalConfig): void {
    const bank = this.findBankByBin(next.bankBin);
    const normalized: StoreOperationalConfig = {
      ...next,
      bankBin: (next.bankBin || DEFAULT_STORE_CONFIG.bankBin).trim(),
      bankName: bank?.shortName || next.bankName.trim() || DEFAULT_STORE_CONFIG.bankName,
      bankBranch: bank?.fullName || next.bankBranch.trim() || DEFAULT_STORE_CONFIG.bankBranch,
      bankAccountNumber: next.bankAccountNumber.replace(/\s+/g, '').trim(),
      bankAccountHolder: this.normalizeAccountHolder(next.bankAccountHolder),
      freeshipThreshold: Math.max(0, Number(next.freeshipThreshold) || 0),
      standardShippingRate: Math.max(0, Number(next.standardShippingRate) || 0),
      expressColdShippingRate: Math.max(0, Number(next.expressColdShippingRate) || 0),
    };

    this.config.set(normalized);
    this.saveToStorage(normalized);
  }

  /**
   * Khôi phục cấu hình mặc định (Timo 963388 • 0708411705 • TRUONG QUOC KHANH)
   */
  resetDefaults(): StoreOperationalConfig {
    const fresh = { ...DEFAULT_STORE_CONFIG };
    this.config.set(fresh);
    this.saveToStorage(fresh);
    return fresh;
  }

  /**
   * Tạo URL ảnh mã VietQR động chuẩn NAPAS247 qua img.vietqr.io.
   * Quét bằng mọi app ngân hàng Việt Nam sẽ điền chính xác ngân hàng, STK, tên chủ TK, số tiền và nội dung CK.
   */
  buildVietQrUrl(options: BuildVietQrOptions = {}): string {
    const current = this.config();
    const bin = (options.override?.bankBin ?? current.bankBin).trim() || DEFAULT_STORE_CONFIG.bankBin;
    const accountNumber = (
      options.override?.bankAccountNumber ?? current.bankAccountNumber
    )
      .replace(/\s+/g, '')
      .trim() || DEFAULT_STORE_CONFIG.bankAccountNumber;
    const accountHolder = this.normalizeAccountHolder(
      options.override?.bankAccountHolder ?? current.bankAccountHolder
    );
    const template = options.template ?? 'compact2';

    const params = new URLSearchParams();
    if (typeof options.amount === 'number' && options.amount > 0) {
      params.set('amount', Math.round(options.amount).toString());
    }
    if (options.addInfo && options.addInfo.trim().length > 0) {
      params.set('addInfo', options.addInfo.trim());
    }
    if (accountHolder) {
      params.set('accountName', accountHolder);
    }

    const query = params.toString();
    return `https://img.vietqr.io/image/${encodeURIComponent(bin)}-${encodeURIComponent(accountNumber)}-${template}.png${query ? '?' + query : ''}`;
  }

  /**
   * Chuẩn hóa tên chủ tài khoản sang chữ in hoa không dấu chuẩn NAPAS247
   */
  normalizeAccountHolder(raw: string): string {
    return (raw || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toUpperCase()
      .replace(/\s+/g, ' ')
      .trim();
  }

  private loadFromStorage(): StoreOperationalConfig {
    if (typeof localStorage === 'undefined') {
      return { ...DEFAULT_STORE_CONFIG };
    }
    try {
      const raw = localStorage.getItem(STORE_CONFIG_STORAGE_KEY);
      if (!raw) {
        return { ...DEFAULT_STORE_CONFIG };
      }
      const parsed = JSON.parse(raw) as Partial<StoreOperationalConfig>;
      return {
        ...DEFAULT_STORE_CONFIG,
        ...parsed,
      };
    } catch {
      return { ...DEFAULT_STORE_CONFIG };
    }
  }

  private saveToStorage(value: StoreOperationalConfig): void {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(STORE_CONFIG_STORAGE_KEY, JSON.stringify(value));
    } catch {
      // Ignore storage quota errors
    }
  }
}
