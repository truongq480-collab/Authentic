// [FLOW-08] Xử lý Đơn hàng (Admin) — Popup chi tiết đơn hàng dùng chung (Dashboard & Orders)
import {
  Component,
  ChangeDetectionStrategy,
  inject,
  input,
  output,
  signal,
  computed,
  DestroyRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CurrencyVndPipe } from '../../../../../shared/pipes/currency-vnd.pipe';
import { ApiService } from '../../../../../core/services/api.service';
import {
  Order,
  OrderDecantStatus,
  PaymentStatus,
  normalizeOrderStatus,
} from '../../../../../core/models/order.model';
import { Product } from '../../../../../core/models/product.model';

type ModalOrderStatusKey = 'pending' | 'preparing' | 'shipping' | 'completed' | 'cancelled';

interface ParsedOrderNote {
  label: string;
  text: string;
  icon: string;
}

interface ModalOrderLineItem {
  id: string;
  productName: string;
  brand: string;
  volumeMl: number;
  isDecant: boolean;
  quantity: number;
  totalPrice: number;
  image: string;
  initials: string;
}

interface ModalOrderView {
  id: string;
  code: string;
  channel: 'ONLINE' | 'POS';
  timeString: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  parsedNotes: ParsedOrderNote[];
  paymentMethodLabel: string;
  paymentStatus: PaymentStatus;
  statusKey: ModalOrderStatusKey;
  stepIndex: number;
  cancelReason: string;
  voucherCode: string;
  subtotal: number;
  discountAmount: number;
  totalAmount: number;
  items: ModalOrderLineItem[];
}

@Component({
  selector: 'app-admin-order-detail-modal',
  imports: [CommonModule, FormsModule, CurrencyVndPipe],
  templateUrl: './order-detail-modal.component.html',
  styleUrl: './order-detail-modal.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onEscape()',
  },
})
export class OrderDetailModalComponent {
  private readonly apiService = inject(ApiService);
  private readonly destroyRef = inject(DestroyRef);

  readonly order = input<Order | null>(null);
  readonly productsCatalog = input<Product[]>([]);

  readonly closed = output<void>();
  readonly orderUpdated = output<Order>();
  readonly notify = output<string>();

  readonly isUpdating = signal<boolean>(false);
  readonly showCancelBox = signal<boolean>(false);
  readonly cancelReasonInput = signal<string>('');
  readonly brokenImageIds = signal<Set<string>>(new Set());

  readonly view = computed<ModalOrderView | null>(() => {
    const order = this.order();
    if (!order) return null;

    const catalog = this.productsCatalog().length > 0 ? this.productsCatalog() : this.apiService.products();
    const broken = this.brokenImageIds();

    const code = order.orderCode || order.id;
    const timeDate = order.createdAt ? new Date(order.createdAt) : new Date();
    const timeString = `${timeDate.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} · ${timeDate.toLocaleDateString('vi-VN')}`;

    const pmRaw = (order.paymentMethod || 'COD').toUpperCase();
    const paymentMethodLabel =
      pmRaw === 'COD'
        ? 'COD (Tiền mặt)'
        : pmRaw === 'VIETQR'
          ? 'VietQR'
          : pmRaw === 'MOMO'
            ? 'Ví MoMo'
            : pmRaw === 'VNPAY'
              ? 'VNPay'
              : pmRaw === 'CARD'
                ? 'Thẻ ngân hàng'
                : pmRaw === 'CASH'
                  ? 'Tiền mặt tại quầy'
                  : order.paymentMethod || 'COD';

    const paymentStatus: PaymentStatus = order.paymentStatus || 'UNPAID';
    const canonicalStatus = normalizeOrderStatus(order.status);

    let statusKey: ModalOrderStatusKey = 'pending';
    if (canonicalStatus === 'CONFIRMED') {
      statusKey = 'preparing';
    } else if (canonicalStatus === 'SHIPPING') {
      statusKey = 'shipping';
    } else if (canonicalStatus === 'COMPLETED' && paymentStatus === 'PAID') {
      statusKey = 'completed';
    } else if (canonicalStatus === 'COMPLETED') {
      statusKey = 'shipping';
    } else if (canonicalStatus === 'CANCELLED') {
      statusKey = 'cancelled';
    }

    let stepIndex = 1;
    if (statusKey === 'preparing') stepIndex = 2;
    else if (statusKey === 'shipping') stepIndex = canonicalStatus === 'COMPLETED' ? 4 : 3;
    else if (statusKey === 'completed') stepIndex = 5;
    else if (statusKey === 'cancelled') stepIndex = 0;

    const items: ModalOrderLineItem[] = (order.items || []).map((item, idx) => {
      const matchedProd = catalog.find(
        (p) =>
          p.id === item.productId ||
          p.name.trim().toLowerCase() === (item.productName || '').trim().toLowerCase()
      );
      const itemId = item.itemId || `${order.id}-item-${idx + 1}`;
      const candidateImg = item.image || matchedProd?.thumbnail || matchedProd?.images?.[0] || '';
      const image = candidateImg && !broken.has(itemId) ? candidateImg : '';
      const unitPrice = Number(item.priceAtPurchase ?? item.unitPrice) || 0;
      const qty = Number(item.quantity) || 1;
      const words = (item.productName || 'NH').trim().split(/\s+/);
      const initials = ((words[0]?.[0] || '') + (words[1]?.[0] || words[0]?.[1] || '')).toUpperCase();

      return {
        id: itemId,
        productName: item.productName,
        brand: item.brand || matchedProd?.brand || 'Authentic',
        volumeMl: item.volumeMl,
        isDecant: item.isDecant !== false && item.volumeMl < 50,
        quantity: qty,
        totalPrice: Number(item.totalPrice) || unitPrice * qty,
        image,
        initials: initials || 'NH',
      };
    });

    const subtotal =
      Number(order.subtotal) || items.reduce((sum, i) => sum + i.totalPrice, 0);

    return {
      id: order.id,
      code,
      channel: order.orderChannel === 'POS' ? 'POS' : 'ONLINE',
      timeString,
      customerName: order.customer?.name || 'Khách hàng',
      customerPhone: order.customer?.phone || '—',
      customerAddress: order.customer?.shippingAddress || 'Nhận trực tiếp tại cửa hàng',
      parsedNotes: this.parseCustomerNote(order.customer?.customerNote || ''),
      paymentMethodLabel,
      paymentStatus,
      statusKey,
      stepIndex,
      cancelReason: order.cancelReason || '',
      voucherCode: order.voucherCode || '',
      subtotal,
      discountAmount: Number(order.discountAmount) || 0,
      totalAmount: Number(order.finalTotal) || 0,
      items,
    };
  });

  onEscape(): void {
    if (this.order()) {
      this.close();
    }
  }

  close(): void {
    this.showCancelBox.set(false);
    this.cancelReasonInput.set('');
    this.closed.emit();
  }

  onItemImageError(itemId: string): void {
    this.brokenImageIds.update((prev) => {
      const next = new Set(prev);
      next.add(itemId);
      return next;
    });
  }

  copyText(value: string, label: string): void {
    if (!value) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(value).catch(() => {});
    }
    this.notify.emit(`Đã sao chép ${label}: ${value}`);
  }

  private parseCustomerNote(note: string): ParsedOrderNote[] {
    if (!note) return [];
    return note
      .split('|')
      .map((part) => part.trim())
      .filter(Boolean)
      .filter((part) => {
        const upper = part.replace(/^\[|\]$/g, '').trim().toUpperCase();
        return (
          !upper.includes('HỎA TỐC') &&
          !upper.includes('BẢO ÔN') &&
          !upper.includes('GIAO TIÊU CHUẨN') &&
          !upper.includes('PHƯƠNG THỨC GIAO')
        );
      })
      .map((part) => {
        const clean = part.replace(/^\[|\]$/g, '').trim();
        const upper = clean.toUpperCase();
        if (upper.includes('GÓI QUÀ') || upper.includes('HỘP NHUNG')) {
          return { label: 'Gói quà', text: clean, icon: 'redeem' };
        }
        if (upper.startsWith('THIỆP')) {
          return {
            label: 'Thiệp chúc',
            text: clean.replace(/^Thiệp[^:]*:\s*/i, '').trim() || clean,
            icon: 'mail',
          };
        }
        if (upper.startsWith('MẪU THỬ')) {
          return {
            label: 'Mẫu thử tặng kèm',
            text: clean.replace(/^Mẫu thử[^:]*:\s*/i, '').trim() || clean,
            icon: 'science',
          };
        }
        if (upper.startsWith('DẶN DÒ')) {
          return {
            label: 'Dặn dò giao hàng',
            text: clean.replace(/^Dặn dò:\s*/i, '').trim() || clean,
            icon: 'sticky_note_2',
          };
        }
        return { label: 'Ghi chú', text: clean, icon: 'notes' };
      });
  }

  private updateOrderWorkflow(
    cur: ModalOrderView,
    payload: {
      status?: OrderDecantStatus;
      paymentStatus?: PaymentStatus;
      cancelReason?: string;
    },
    successMsg: string
  ): void {
    if (this.isUpdating()) return;
    this.isUpdating.set(true);

    this.apiService
      .updateOrderWorkflowApi(cur.id, payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.isUpdating.set(false);
          if (updated) {
            this.showCancelBox.set(false);
            this.cancelReasonInput.set('');
            this.orderUpdated.emit(updated);
            this.notify.emit(successMsg);
          } else {
            this.notify.emit(
              'Không thể cập nhật đơn hàng lên máy chủ. Vui lòng kiểm tra kết nối Backend.'
            );
          }
        },
        error: () => {
          this.isUpdating.set(false);
          this.notify.emit(
            'Không thể cập nhật đơn hàng lên máy chủ. Vui lòng kiểm tra kết nối Backend.'
          );
        },
      });
  }

  advanceOrderStatus(cur: ModalOrderView): void {
    if (cur.statusKey === 'pending') {
      this.updateOrderWorkflow(cur, { status: 'CONFIRMED' }, `Đã xác nhận đơn ${cur.code} (CONFIRMED).`);
    } else if (cur.statusKey === 'preparing') {
      this.updateOrderWorkflow(
        cur,
        { status: 'SHIPPING' },
        `Đơn ${cur.code} đã bàn giao vận chuyển → Đang giao hàng (SHIPPING).`
      );
    } else if (cur.statusKey === 'shipping') {
      if (cur.paymentStatus !== 'PAID') {
        this.notify.emit(
          `Chưa thể hoàn tất đơn ${cur.code}: vui lòng xác nhận Đã nhận tiền (PAID) trước khi chốt hoàn tất (áp dụng cho cả QR & COD).`
        );
        return;
      }
      this.updateOrderWorkflow(
        cur,
        { status: 'COMPLETED' },
        `Đơn ${cur.code} đã nhận đủ tiền và giao hàng thành công → Hoàn tất!`
      );
    }
  }

  canSetPaymentStatus(cur: ModalOrderView, target: PaymentStatus): boolean {
    if (cur.paymentStatus === target) return true;
    if (cur.paymentStatus === 'REFUNDED') return false;

    if (target === 'REFUNDED') {
      return cur.paymentStatus === 'PAID' && (cur.statusKey === 'cancelled' || cur.statusKey === 'completed');
    }
    if (target === 'UNPAID') {
      return cur.statusKey !== 'completed' && cur.statusKey !== 'cancelled';
    }
    if (target === 'PAID') {
      return cur.statusKey !== 'cancelled';
    }
    return false;
  }

  getPaymentStatusTooltip(cur: ModalOrderView, target: PaymentStatus): string {
    if (cur.paymentStatus === target) return 'Trạng thái thanh toán hiện tại';
    if (cur.paymentStatus === 'REFUNDED') return 'Đơn đã chốt hoàn tiền, không thể đổi ngược';
    if (target === 'REFUNDED') {
      if (cur.paymentStatus !== 'PAID') return 'Chỉ hoàn tiền khi đơn đã thanh toán';
      if (cur.statusKey !== 'cancelled' && cur.statusKey !== 'completed') {
        return 'Chỉ hoàn tiền khi đơn đã hủy hoặc đã hoàn thành';
      }
      return 'Xác nhận đã hoàn tiền lại cho khách hàng';
    }
    if (target === 'UNPAID' && cur.statusKey === 'completed') {
      return 'Đơn đã hoàn thành không thể chuyển về Chưa thanh toán';
    }
    if (target === 'PAID' && cur.statusKey === 'cancelled') {
      return 'Không thể đánh dấu Đã thanh toán trên đơn đã hủy';
    }
    return '';
  }

  updatePaymentStatus(cur: ModalOrderView, nextPaymentStatus: PaymentStatus): void {
    if (cur.paymentStatus === nextPaymentStatus || !this.canSetPaymentStatus(cur, nextPaymentStatus)) return;
    const label =
      nextPaymentStatus === 'PAID'
        ? 'Đã thanh toán'
        : nextPaymentStatus === 'REFUNDED'
          ? 'Đã hoàn tiền'
          : 'Chưa thanh toán';
    this.updateOrderWorkflow(
      cur,
      { paymentStatus: nextPaymentStatus },
      `Đã cập nhật thanh toán đơn ${cur.code} sang "${label}".`
    );
  }

  confirmCancelOrder(cur: ModalOrderView): void {
    const reason = this.cancelReasonInput().trim();
    if (!reason) {
      this.notify.emit('Vui lòng nhập lý do hủy đơn trước khi xác nhận.');
      return;
    }
    this.updateOrderWorkflow(
      cur,
      { status: 'CANCELLED', cancelReason: reason },
      `Đã hủy đơn ${cur.code} và tự động hoàn trả tồn kho biến thể.`
    );
  }

  printOrderSlip(): void {
    if (typeof window !== 'undefined') {
      window.print();
    }
  }
}
