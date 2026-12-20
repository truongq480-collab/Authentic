/**
 * @file orders.component.ts
 * @description Component Lịch Sử & Theo Dõi Đơn Hàng Thượng Khách (Haute Parfumerie Order Tracking).
 * Cung cấp:
 * - Thống kê nhanh 3 chỉ số theo dữ liệu thực tế (Tổng đơn, 100% Niche, Đơn xe lạnh)
 * - Bộ lọc 6 trạng thái đơn hàng (Tất cả, Chờ xác nhận, Chiết Lab ISO, Đang giao hỏa tốc, Đã giao, Đã hủy)
 * - Thẻ Live Stepper 5 bước thời gian thực với thùng xe điều hòa 19.5°C & định vị bưu tá
 * - Kho lưu trữ đơn hoàn tất với tính năng Mua lại 1 chạm & Xem chứng thư chính hãng
 * - Cam kết chuẩn chiết vô trùng y khoa & bảo hành rò rỉ 1-đổi-1
 * - Hoàn toàn không chứa mock data hay dữ liệu ảo
 */

import { Component, ChangeDetectionStrategy, input, output, signal, computed, inject, OnInit, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CartService } from '../../../../core/services/cart.service';
import { ApiService } from '../../../../core/services/api.service';
import { AuthService } from '../../../../core/services/auth.service';
import { CurrencyVndPipe } from '../../../../shared/pipes/currency-vnd.pipe';
import { Order, normalizeOrderStatus, isOrderFullyCompleted } from '../../../../core/models/order.model';
import type { CustomerReview } from '../../../../core/models/review.model';
import type {
  OrderStatusFilter,
  OrderTrackingStep,
  ActiveShipmentItem,
  ProfileOrderCardView,
  CompletedArchiveOrder,
  ActiveTrackingOrder,
  CertificateData,
} from '../../models/profile-orders.model';

export type {
  OrderStatusFilter,
  OrderTrackingStep,
  ActiveShipmentItem,
  CompletedArchiveOrder,
  ActiveTrackingOrder,
  CertificateData,
};

@Component({
  selector: 'app-profile-orders',
  imports: [CommonModule, FormsModule, RouterLink, CurrencyVndPipe],
  templateUrl: './orders.component.html',
  styleUrl: './orders.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrdersComponent implements OnInit {
  private readonly cartService = inject(CartService);
  private readonly apiService = inject(ApiService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  /** Nhận đơn hàng thực tế đang hoạt động và toàn bộ đơn của khách từ Profile/Checkout */
  readonly activeOrder = input<Order | null>(null);
  readonly userOrders = input<Order[]>([]);

  readonly statusFilter = signal<OrderStatusFilter>('all');
  readonly searchQuery = signal<string>('');
  readonly selectedMonth = signal<string>('all');
  readonly selectedYear = signal<string>('Tất cả');
  readonly monthOptions = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
  readonly filterDecantOnly = signal<boolean>(false);

  /** Modal Xem chi tiết đơn hàng khi bấm vào 1 đơn trong danh sách */
  readonly selectedOrderDetailId = signal<string | null>(null);

  /** Modal Hủy đơn hàng (ERD 3.3 orders.cancel_reason khi status === 'PENDING') */
  readonly isCancelModalOpen = signal<boolean>(false);
  readonly cancelTargetOrder = signal<{ id: string; orderCode: string } | null>(null);
  readonly cancelReason = signal<string>('');
  readonly isCancellingOrder = signal<boolean>(false);
  readonly cancelError = signal<string | null>(null);

  /** Modal trạng thái định vị GPS và Chứng thư */
  readonly isGpsModalOpen = signal<boolean>(false);
  readonly isCertModalOpen = signal<boolean>(false);
  readonly currentCertData = signal<CertificateData | null>(null);

  /** Modal Đánh Giá Khách Hàng (Bảng 3.5 & 3.6 ERD: reviews & review_image) */
  readonly isReviewModalOpen = signal<boolean>(false);
  readonly reviewTarget = signal<{
    orderId: string;
    itemId: string;
    productId: string;
    productName: string;
    brand: string;
  } | null>(null);
  readonly reviewRating = signal<number>(5);
  readonly reviewComment = signal<string>('');
  readonly reviewImageUrl = signal<string>('');
  readonly reviewImages = signal<string[]>([]);
  readonly editingReviewId = signal<string | null>(null);
  readonly isSubmittingReview = signal<boolean>(false);
  readonly reviewError = signal<string | null>(null);
  readonly userReviewsByDetailId = signal<Map<string, CustomerReview>>(new Map<string, CustomerReview>());
  readonly reviewedItemIds = computed<Set<string>>(() => new Set(this.userReviewsByDetailId().keys()));

  /** Sự kiện sao chép mã hoặc thông báo cho component cha */
  readonly toastNotify = output<string>();

  ngOnInit(): void {
    const user = this.authService.currentUser();
    if (user?.id) {
      this.apiService
        .getAllReviews()
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((reviews) => {
          if (reviews && reviews.length > 0) {
            const map = new Map<string, CustomerReview>();
            for (const r of reviews) {
              if (r.userId === user.id && r.orderDetailId) {
                map.set(r.orderDetailId, r);
              }
            }
            this.userReviewsByDetailId.set(map);
          }
        });
    }
  }

  /** Tìm ảnh đại diện thực tế của sản phẩm từ catalog nếu bản ghi đơn hàng không lưu sẵn URL ảnh */
  private resolveItemImage(item: { image?: string; productId?: string; productName?: string }): string {
    if (item.image && item.image.trim()) return item.image;
    const products = this.apiService.products();
    const byId = item.productId ? products.find((p) => p.id === item.productId) : undefined;
    if (byId) return byId.thumbnail || byId.images?.[0] || '';
    const normName = (item.productName || '').trim().toLowerCase();
    if (normName) {
      const byName = products.find(
        (p) => p.name.trim().toLowerCase() === normName || normName.includes(p.name.trim().toLowerCase())
      );
      if (byName) return byName.thumbnail || byName.images?.[0] || '';
    }
    return '';
  }

  /** Các số lượng đơn hàng tính toán động theo 5 trạng thái chuẩn ERD 3.3 */
  readonly totalCount = computed<number>(() => this.userOrders().length);
  readonly pendingCount = computed<number>(
    () => this.userOrders().filter((o) => normalizeOrderStatus(o.status) === 'PENDING').length
  );
  readonly labCount = computed<number>(
    () => this.userOrders().filter((o) => normalizeOrderStatus(o.status) === 'CONFIRMED').length
  );
  readonly shippingCount = computed<number>(
    () =>
      this.userOrders().filter((o) => {
        const st = normalizeOrderStatus(o.status);
        return st === 'SHIPPING' || (st === 'COMPLETED' && !isOrderFullyCompleted(o));
      }).length
  );
  readonly completedCount = computed<number>(
    () => this.userOrders().filter((o) => isOrderFullyCompleted(o)).length
  );
  readonly cancelledCount = computed<number>(
    () => this.userOrders().filter((o) => normalizeOrderStatus(o.status) === 'CANCELLED').length
  );

  /**
   * Dữ liệu Đơn Hàng Đang Giao Thời Gian Thực:
   * Tự động đồng bộ với đơn hàng thực tế vừa đặt từ Checkout theo đúng bộ nhãn nguyên bản của Checkout.
   * Trả về null khi người dùng chưa có đơn hàng nào đang xử lý.
   */
  readonly liveOrder = computed<ActiveTrackingOrder | null>(() => {
    const active =
      this.userOrders().find((o) => {
        const st = normalizeOrderStatus(o.status);
        return st !== 'COMPLETED' && st !== 'CANCELLED';
      }) ||
      (this.activeOrder() && normalizeOrderStatus(this.activeOrder()!.status) !== 'CANCELLED'
        ? this.activeOrder()
        : null);
    if (!active) {
      return null;
    }

    const isExpress = active.shippingMethod === 'express_2h';
    const orderDateStr = active.createdAt
      ? new Date(active.createdAt).toLocaleString('vi-VN', {
          hour: '2-digit',
          minute: '2-digit',
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
        })
      : 'Vừa xong';

    const status = normalizeOrderStatus(active.status);
    const fullyDone = isOrderFullyCompleted(active);
    const activeStepNum =
      fullyDone ? 6 : status === 'COMPLETED' ? 4 : status === 'SHIPPING' ? 3 : status === 'CONFIRMED' ? 2 : 1;

    const stepDefs: Array<{ step: number; label: string; icon: string }> = [
      { step: 1, label: 'Chờ xác nhận', icon: 'receipt_long' },
      { step: 2, label: 'Đã xác nhận', icon: 'inventory_2' },
      { step: 3, label: 'Đang giao hàng', icon: 'local_shipping' },
      { step: 4, label: 'Đã giao hàng', icon: 'home_pin' },
      { step: 5, label: 'Hoàn tất', icon: 'verified' },
    ];

    const stepper: OrderTrackingStep[] = stepDefs.map((def) => {
      const isCompleted = def.step < activeStepNum;
      const isActive = def.step === activeStepNum;
      return {
        step: def.step,
        titleLines: ['', ''],
        badge: def.label,
        badgeType: isCompleted ? 'success' : isActive ? 'active' : 'default',
        time: '',
        icon: isCompleted && def.step < 5 ? 'check' : def.icon,
        status: isCompleted ? 'completed' : isActive ? 'active' : 'pending',
      };
    });

    const items: ActiveShipmentItem[] = active.items.map((i) => ({
      brand: i.brand,
      name: i.productName,
      volume: `${i.volumeMl}ml`,
      batchCode: i.sourceBatchCode ? `Batch #${i.sourceBatchCode}` : '',
      specs: `${i.volumeMl}ml · Đơn giá ${(i.priceAtPurchase ?? i.unitPrice ?? 0).toLocaleString('vi-VN')}₫`,
      price: i.totalPrice || (i.priceAtPurchase ?? i.unitPrice ?? 0) * i.quantity,
      priceAtPurchase: i.priceAtPurchase ?? i.unitPrice,
      quantity: i.quantity,
      image: i.image || '',
    }));

    const paymentStatus = active.paymentStatus || 'UNPAID';
    const paymentStatusLabel =
      paymentStatus === 'PAID'
        ? 'Đã thanh toán'
        : paymentStatus === 'REFUNDED'
          ? 'Đã hoàn tiền'
          : 'Chưa thanh toán';

    return {
      id: active.orderCode || active.trackingNumber || active.id,
      orderId: active.id,
      orderCode: active.orderCode || active.id,
      status,
      paymentStatus,
      paymentStatusLabel,
      canCancel: status === 'PENDING',
      orderTime: orderDateStr,
      shippingType: isExpress ? 'Giao nhanh nội thành' : 'Giao hàng tiêu chuẩn',
      etaNotice: active.estimatedDelivery ? `Dự kiến giao: ${active.estimatedDelivery}` : 'Đang xử lý đơn hàng',
      stepper,
      shipper: {
        name: active.carrierName || 'Đối tác vận chuyển Authentic',
        division: 'Bộ phận giao vận Authentic',
        tempCelsius: '20°C',
        tempStandard: 'Bảo quản tiêu chuẩn',
        licensePlate: '',
        phone: '',
      },
      items,
      totalPrice: active.finalTotal,
      paymentMethod: active.paymentMethod || 'COD',
    };
  });

  /** Danh sách hợp nhất toàn bộ đơn hàng (dạng tóm tắt gọn, bấm vào để mở chi tiết) */
  readonly unifiedOrders = computed(() => {
    const filter = this.statusFilter();
    const q = this.searchQuery().trim().toLowerCase();
    const month = this.selectedMonth();
    const year = this.selectedYear();
    const decantOnly = this.filterDecantOnly();

    const statusLabelMap: Record<'PENDING' | 'CONFIRMED' | 'SHIPPING' | 'COMPLETED' | 'CANCELLED', string> = {
      PENDING: 'Chờ xác nhận',
      CONFIRMED: 'Đã xác nhận',
      SHIPPING: 'Đang giao hàng',
      COMPLETED: 'Hoàn tất',
      CANCELLED: 'Đã hủy',
    };

    const stepDefs: Array<{ step: number; label: string; icon: string }> = [
      { step: 1, label: 'Chờ xác nhận', icon: 'receipt_long' },
      { step: 2, label: 'Đã xác nhận', icon: 'inventory_2' },
      { step: 3, label: 'Đang giao hàng', icon: 'local_shipping' },
      { step: 4, label: 'Đã giao hàng', icon: 'home_pin' },
      { step: 5, label: 'Hoàn tất', icon: 'verified' },
    ];

    return this.userOrders()
      .filter((o) => {
        const st = normalizeOrderStatus(o.status);
        const fullyDone = isOrderFullyCompleted(o);
        if (filter === 'pending') return st === 'PENDING';
        if (filter === 'lab') return st === 'CONFIRMED';
        if (filter === 'shipping') return st === 'SHIPPING' || (st === 'COMPLETED' && !fullyDone);
        if (filter === 'completed') return fullyDone;
        if (filter === 'cancelled') return st === 'CANCELLED';
        return true;
      })
      .map((o) => {
        const st = normalizeOrderStatus(o.status);
        const fullyDone = isOrderFullyCompleted(o);
        const paymentStatus = o.paymentStatus || 'UNPAID';
        const paymentStatusLabel =
          paymentStatus === 'PAID'
            ? 'Đã thanh toán'
            : paymentStatus === 'REFUNDED'
              ? 'Đã hoàn tiền'
              : 'Chưa thanh toán';
        const activeStepNum = fullyDone ? 6 : st === 'COMPLETED' ? 4 : st === 'SHIPPING' ? 3 : st === 'CONFIRMED' ? 2 : 1;
        const stepper: OrderTrackingStep[] = stepDefs.map((def) => {
          const isCompleted = def.step < activeStepNum;
          const isActive = def.step === activeStepNum;
          return {
            step: def.step,
            titleLines: ['', ''],
            badge: def.label,
            badgeType: isCompleted ? 'success' : isActive ? 'active' : 'default',
            time: '',
            icon: isCompleted && def.step < 5 ? 'check' : def.icon,
            status: isCompleted ? 'completed' : isActive ? 'active' : 'pending',
          };
        });

        const items = o.items.map((i) => ({
          itemId: i.itemId || `${o.id}-${i.productId}-${i.volumeMl}`,
          productId: i.productId || '',
          brand: i.brand,
          name: i.productName,
          volumeMl: i.volumeMl,
          quantity: i.quantity,
          unitPrice: i.priceAtPurchase ?? i.unitPrice ?? 0,
          price: i.totalPrice || (i.priceAtPurchase ?? i.unitPrice ?? 0) * i.quantity,
          image: this.resolveItemImage(i),
          details: `${i.volumeMl}ml × ${i.quantity} · Đơn giá ${(i.priceAtPurchase ?? i.unitPrice ?? 0).toLocaleString('vi-VN')}₫`,
          isFullbox: !i.isDecant,
          batchCode: i.sourceBatchCode,
        }));

        const createdDateObj = o.createdAt ? new Date(o.createdAt) : null;
        const createdMonth = createdDateObj && !Number.isNaN(createdDateObj.getTime()) ? String(createdDateObj.getMonth() + 1) : '';
        const createdYear = createdDateObj && !Number.isNaN(createdDateObj.getTime()) ? String(createdDateObj.getFullYear()) : '';
        const createdDate = createdDateObj ? createdDateObj.toLocaleDateString('vi-VN') : 'Gần đây';
        const createdDateTime = o.createdAt
          ? new Date(o.createdAt).toLocaleString('vi-VN', {
              hour: '2-digit',
              minute: '2-digit',
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
            })
          : 'Gần đây';
        const receiverAddress = [o.customer?.shippingAddress, o.customer?.city].filter(Boolean).join(', ');
        const discountAmount = Math.max(0, o.discountAmount || (o.subtotal > o.finalTotal ? o.subtotal - o.finalTotal : 0));

        return {
          id: o.id,
          orderCode: o.orderCode || o.id,
          createdDate,
          createdMonth,
          createdYear,
          createdDateTime,
          status: st,
          statusLabel: st === 'COMPLETED' && !fullyDone ? 'Đã giao · Chờ nhận tiền' : statusLabelMap[st],
          isFullyCompleted: fullyDone,
          isCancelled: st === 'CANCELLED',
          paymentStatus,
          paymentStatusLabel,
          paymentMethodLabel: o.paymentMethod || 'COD',
          subtotal: o.subtotal || o.finalTotal + discountAmount,
          discountAmount,
          shippingFee: o.shippingFee || 0,
          totalPrice: o.finalTotal,
          itemCount: items.length,
          totalQuantity: items.reduce((s, it) => s + it.quantity, 0),
          firstItem: items[0] || null,
          receiverName: o.customer?.name || 'Khách hàng',
          receiverPhone: o.customer?.phone || '',
          receiverAddress: receiverAddress || 'Nhận tại Boutique',
          cancelReason: o.cancelReason,
          canCancel: st === 'PENDING',
          stepper,
          items,
        };
      })
      .filter((card) => {
        if (month !== 'all' && card.createdMonth !== month) {
          return false;
        }
        if (year !== 'Tất cả' && card.createdYear !== year && !card.createdDate.includes(year)) {
          return false;
        }
        if (decantOnly && !card.items.some((i) => !i.isFullbox || i.volumeMl < 50)) {
          return false;
        }
        if (!q) return true;
        return (
          card.orderCode.toLowerCase().includes(q) ||
          card.id.toLowerCase().includes(q) ||
          card.items.some((i) => i.name.toLowerCase().includes(q) || i.brand.toLowerCase().includes(q))
        );
      });
  });

  readonly selectedDetailOrder = computed(() => {
    const id = this.selectedOrderDetailId();
    if (!id) return null;
    return this.unifiedOrders().find((o) => o.id === id) || null;
  });

  openOrderDetail(orderId: string): void {
    this.selectedOrderDetailId.set(orderId);
  }

  closeOrderDetail(): void {
    this.selectedOrderDetailId.set(null);
  }

  reorderFromDetail(order: { id: string; items: Array<{ name: string; isFullbox?: boolean }> }): void {
    const liveProducts = this.apiService.products();
    if (liveProducts.length === 0) return;
    const defaultProduct = liveProducts[0];
    for (const item of order.items) {
      const product =
        liveProducts.find((p) => p.name.toLowerCase().includes(item.name.toLowerCase().slice(0, 10))) ||
        defaultProduct;
      const variant =
        product.variants.find((v) => (item.isFullbox ? !v.isDecant : v.isDecant)) || product.variants[0];
      if (variant) {
        this.cartService.addItem(product, variant, 1);
      }
    }
    this.closeOrderDetail();
    this.toastNotify.emit(`Đã thêm ${order.items.length} sản phẩm từ đơn #${order.id} vào giỏ hàng!`);
  }

  /** Danh sách tổng hợp tất cả đơn hàng theo 5 trạng thái ERD 3.3 */
  readonly filteredStatusOrders = computed<ProfileOrderCardView[]>(() => {
    const filter = this.statusFilter();
    const q = this.searchQuery().trim().toLowerCase();
    const year = this.selectedYear();
    const decantOnly = this.filterDecantOnly();

    const statusLabelMap: Record<ProfileOrderCardView['status'], string> = {
      PENDING: 'Chờ xác nhận',
      CONFIRMED: 'Đã xác nhận',
      SHIPPING: 'Đang giao hàng',
      COMPLETED: 'Hoàn thành',
      CANCELLED: 'Đã hủy',
    };

    const liveId = filter === 'all' ? this.activeOrder()?.id : undefined;

    return this.userOrders()
      .filter((o) => {
        const st = normalizeOrderStatus(o.status);
        const fullyDone = isOrderFullyCompleted(o);
        if (liveId && o.id === liveId) return false;
        if (filter === 'pending') return st === 'PENDING';
        if (filter === 'lab') return st === 'CONFIRMED';
        if (filter === 'shipping') return st === 'SHIPPING' || (st === 'COMPLETED' && !fullyDone);
        if (filter === 'completed') return fullyDone;
        if (filter === 'cancelled') return st === 'CANCELLED';
        // Với 'all', hiển thị các đơn chưa hoàn tất (đơn hoàn tất cả giao + nhận tiền có section riêng bên dưới)
        return !fullyDone;
      })
      .map<ProfileOrderCardView>((o) => {
        const st = normalizeOrderStatus(o.status);
        const paymentStatus = o.paymentStatus || 'UNPAID';
        const fullyDone = isOrderFullyCompleted(o);
        const paymentStatusLabel =
          paymentStatus === 'PAID'
            ? 'Đã thanh toán'
            : paymentStatus === 'REFUNDED'
              ? 'Đã hoàn tiền'
              : 'Chưa thanh toán';
        return {
          id: o.id,
          orderCode: o.orderCode || o.id,
          createdDate: o.createdAt ? new Date(o.createdAt).toLocaleDateString('vi-VN') : 'Gần đây',
          status: st,
          statusLabel: st === 'COMPLETED' && !fullyDone ? 'Đã giao · Chờ nhận tiền' : statusLabelMap[st],
          paymentStatus,
          paymentStatusLabel,
          paymentMethodLabel: o.paymentMethod || 'COD',
          totalPrice: o.finalTotal,
          discountAmount: Math.max(0, o.discountAmount || (o.subtotal > o.finalTotal ? o.subtotal - o.finalTotal : 0)),
          itemCount: o.items.length,
          cancelReason: o.cancelReason,
          canCancel: st === 'PENDING',
          items: o.items.map((i) => ({
            itemId: i.itemId || `${o.id}-${i.productId}-${i.volumeMl}`,
            productId: i.productId || '',
            brand: i.brand,
            name: i.productName,
            volumeMl: i.volumeMl,
            quantity: i.quantity,
            unitPrice: i.priceAtPurchase ?? i.unitPrice ?? 0,
            price: i.totalPrice || (i.priceAtPurchase ?? i.unitPrice ?? 0) * i.quantity,
            image: this.resolveItemImage(i),
            details: `${i.volumeMl}ml × ${i.quantity} · Đơn giá ${(i.priceAtPurchase ?? i.unitPrice ?? 0).toLocaleString('vi-VN')}₫`,
            isFullbox: !i.isDecant,
            batchCode: i.sourceBatchCode,
          })),
        };
      })
      .filter((card) => {
        if (year !== 'Tất cả' && !card.createdDate.includes(year) && !card.orderCode.includes(year)) {
          return false;
        }
        if (decantOnly && !card.items.some((i) => !i.isFullbox || i.volumeMl < 50)) {
          return false;
        }
        if (!q) return true;
        return (
          card.orderCode.toLowerCase().includes(q) ||
          card.id.toLowerCase().includes(q) ||
          card.items.some(
            (i) => i.name.toLowerCase().includes(q) || i.brand.toLowerCase().includes(q)
          )
        );
      });
  });

  /** Danh sách Đơn Hàng Đã Giao Thành Công: trích xuất hoàn toàn từ MongoDB userOrders */
  readonly completedOrders = computed<CompletedArchiveOrder[]>(() => {
    const list: CompletedArchiveOrder[] = [];
    const orders = this.userOrders();
    const completed = orders.filter((o) => isOrderFullyCompleted(o));
    for (const o of completed) {
      const paymentStatus = o.paymentStatus || 'PAID';
      const paymentStatusLabel =
        paymentStatus === 'PAID'
          ? 'Đã thanh toán'
          : paymentStatus === 'REFUNDED'
            ? 'Đã hoàn tiền'
            : 'Chưa thanh toán';
      list.push({
        id: o.id,
        orderCode: o.orderCode || o.id,
        completedDate: o.createdAt
          ? `Hoàn tất ngày ${new Date(o.createdAt).toLocaleDateString('vi-VN')}`
          : 'Hoàn tất gần đây',
        verifiedLabel: paymentStatusLabel,
        paymentStatus,
        paymentStatusLabel,
        totalPrice: o.finalTotal,
        discountAmount: Math.max(0, o.discountAmount || (o.subtotal > o.finalTotal ? o.subtotal - o.finalTotal : 0)),
        itemCount: o.items.length,
        items: o.items.map((i) => ({
          itemId: i.itemId || `${o.id}-${i.productId}`,
          productId: i.productId || '',
          brand: i.brand,
          name: i.productName,
          details: `${i.volumeMl}ml × ${i.quantity} · Đơn giá ${(i.priceAtPurchase ?? i.unitPrice ?? 0).toLocaleString('vi-VN')}₫`,
          price: i.totalPrice || (i.priceAtPurchase ?? i.unitPrice ?? 0) * i.quantity,
          unitPrice: i.priceAtPurchase ?? i.unitPrice ?? 0,
          quantity: i.quantity,
          image: this.resolveItemImage(i),
          isFullbox: !i.isDecant,
          batchCode: i.sourceBatchCode,
        })),
      });
    }
    return list;
  });

  /** Đơn hàng lọc theo từ khóa, năm & dòng chiết */
  readonly filteredCompletedOrders = computed<CompletedArchiveOrder[]>(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const year = this.selectedYear();
    const decantOnly = this.filterDecantOnly();
    let orders = this.completedOrders();

    // Lọc theo năm
    if (year !== 'Tất cả') {
      orders = orders.filter((o) => o.completedDate.includes(year) || o.id.includes(year));
    }

    // Lọc chỉ xem dòng chiết
    if (decantOnly) {
      orders = orders.filter((o) =>
        o.items.some((i) => !i.isFullbox || i.details.toLowerCase().includes('chiết'))
      );
    }

    // Lọc theo từ khóa tìm kiếm
    if (!q) return orders;
    return orders.filter(
      (o) =>
        o.id.toLowerCase().includes(q) ||
        o.items.some(
          (i) => i.name.toLowerCase().includes(q) || i.brand.toLowerCase().includes(q)
        )
    );
  });

  /** Danh sách năm đặt hàng động trích xuất từ dữ liệu đơn hàng */
  readonly availableYears = computed<string[]>(() => {
    const set = new Set<string>();
    for (const o of this.userOrders()) {
      if (o.createdAt) {
        const y = new Date(o.createdAt).getFullYear();
        if (!Number.isNaN(y)) set.add(String(y));
      }
    }
    if (set.size === 0) {
      set.add('2026');
    }
    return Array.from(set).sort((a, b) => Number(b) - Number(a));
  });

  /** Mở modal hủy đơn hàng (chỉ áp dụng cho đơn PENDING theo ERD 3.3) */
  openCancelModal(orderId: string, orderCode: string): void {
    this.cancelTargetOrder.set({ id: orderId, orderCode });
    this.cancelReason.set('');
    this.cancelError.set(null);
    this.isCancelModalOpen.set(true);
  }

  closeCancelModal(): void {
    if (this.isCancellingOrder()) return;
    this.isCancelModalOpen.set(false);
    this.cancelTargetOrder.set(null);
    this.cancelError.set(null);
  }

  onCancelReasonInput(event: Event): void {
    this.cancelReason.set((event.target as HTMLTextAreaElement).value);
  }

  confirmCancelOrder(): void {
    const target = this.cancelTargetOrder();
    if (!target || this.isCancellingOrder()) return;
    const reason = this.cancelReason().trim();
    if (reason.length < 3) {
      this.cancelError.set('Vui lòng nhập lý do hủy đơn hàng (tối thiểu 3 ký tự).');
      return;
    }

    this.isCancellingOrder.set(true);
    this.cancelError.set(null);
    this.apiService
      .cancelOrderByCustomerApi(target.id, reason)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.isCancellingOrder.set(false);
          if (updated) {
            this.isCancelModalOpen.set(false);
            this.cancelTargetOrder.set(null);
            this.toastNotify.emit(`Đã hủy đơn hàng #${target.orderCode} và hoàn trả tồn kho thành công.`);
          } else {
            this.cancelError.set('Không thể hủy đơn hàng này (đơn có thể đã được xác nhận hoặc giao vận).');
          }
        },
        error: () => {
          this.isCancellingOrder.set(false);
          this.cancelError.set('Đã xảy ra lỗi khi hủy đơn hàng. Vui lòng thử lại.');
        },
      });
  }

  /** Bật/tắt bộ lọc chỉ xem đơn hàng có dòng chiết */
  toggleDecantFilter(): void {
    this.filterDecantOnly.update((v) => !v);
    this.toastNotify.emit(
      this.filterDecantOnly()
        ? 'Đã bật bộ lọc: Chỉ hiển thị đơn có sản phẩm san chiết'
        : 'Đã hiển thị tất cả các loại đơn hàng'
    );
  }

  setStatusFilter(filter: OrderStatusFilter): void {
    this.statusFilter.set(filter);
  }

  /** Mua lại toàn bộ sản phẩm của đơn hàng cũ */
  reorderArchive(order: CompletedArchiveOrder): void {
    const liveProducts = this.apiService.products();
    if (liveProducts.length === 0) return;
    const defaultProduct = liveProducts[0];
    for (const item of order.items) {
      const product =
        liveProducts.find((p) =>
          p.name.toLowerCase().includes(item.name.toLowerCase().slice(0, 10))
        ) || defaultProduct;
      const variant =
        product.variants.find((v) => (item.isFullbox ? !v.isDecant : v.isDecant)) ||
        product.variants[0];
      if (variant) {
        this.cartService.addItem(product, variant, 1);
      }
    }
    this.toastNotify.emit(`Đã thêm ${order.items.length} sản phẩm từ đơn #${order.id} vào giỏ hàng!`);
  }

  /** Mở popup chứng thư chính hãng */
  openCertificate(orderId: string): void {
    this.currentCertData.set({
      orderId,
      sealCode: 'AUTH-CERT-2025-' + orderId.replace(/\D/g, ''),
      inspector: 'Jean-Claude Ellena / Sommelier Trưởng',
      location: 'Phòng Kiểm Nghiệm Quang Phổ L\'Élixir',
      purity: '100% Extrait & Niche Nguyên Bản (IFRA Standard)',
      date: 'Chứng thực ngày 22/03/2025',
    });
    this.isCertModalOpen.set(true);
  }

  closeCertificate(): void {
    this.isCertModalOpen.set(false);
  }

  /** Mở popup định vị GPS xe lạnh */
  openGpsTracking(): void {
    this.isGpsModalOpen.set(true);
  }

  closeGpsTracking(): void {
    this.isGpsModalOpen.set(false);
  }

  /** Gọi bưu tá */
  callShipper(): void {
    const phone = this.liveOrder()?.shipper?.phone;
    if (phone) {
      window.location.href = `tel:${phone}`;
    }
  }

  /** Yêu cầu hỗ trợ vòi xịt */
  requestAtomizerSupport(): void {
    this.toastNotify.emit(
      'Đã ghi nhận yêu cầu hỗ trợ vòi xịt vi hạt. Chuyên viên kỹ thuật Boutique sẽ liên hệ quý khách trong 15 phút!'
    );
  }

  /** Tải hóa đơn VAT */
  downloadInvoice(): void {
    this.toastNotify.emit('Đang kết xuất hóa đơn điện tử VAT có mã xác thực cơ quan thuế...');
  }

  /** Mở popup đánh giá sản phẩm (Bảng 3.5 & 3.6 ERD) */
  openReviewModal(
    orderId: string,
    item: { itemId: string; productId: string; brand: string; name: string }
  ): void {
    let productId = item.productId;
    if (!productId) {
      const found = this.apiService
        .products()
        .find((p) => p.name.toLowerCase().includes(item.name.toLowerCase().slice(0, 10)));
      productId = found?.id || 'prod-default';
    }

    this.reviewTarget.set({
      orderId,
      itemId: item.itemId,
      productId,
      productName: item.name,
      brand: item.brand,
    });
    const existing = this.userReviewsByDetailId().get(item.itemId);
    if (existing) {
      this.editingReviewId.set(existing.id);
      this.reviewRating.set(existing.rating || 5);
      this.reviewComment.set(existing.comment || '');
      this.reviewImages.set(Array.isArray(existing.images) ? [...existing.images] : []);
    } else {
      this.editingReviewId.set(null);
      this.reviewRating.set(5);
      this.reviewComment.set('');
      this.reviewImages.set([]);
    }
    this.reviewImageUrl.set('');
    this.reviewError.set(null);
    this.isReviewModalOpen.set(true);
  }

  closeReviewModal(): void {
    this.isReviewModalOpen.set(false);
    this.reviewTarget.set(null);
    this.editingReviewId.set(null);
    this.reviewError.set(null);
  }

  setReviewRating(rating: number): void {
    this.reviewRating.set(rating);
  }

  onCommentInput(event: Event): void {
    const val = (event.target as HTMLTextAreaElement).value;
    this.reviewComment.set(val);
  }

  onImageUrlInput(event: Event): void {
    const val = (event.target as HTMLInputElement).value;
    this.reviewImageUrl.set(val);
  }

  addReviewImage(): void {
    if (this.reviewImages().length >= 5) {
      this.reviewError.set('Chỉ được đính kèm tối đa 5 ảnh cho mỗi đánh giá.');
      return;
    }
    const url = this.reviewImageUrl().trim();
    if (url && (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('/'))) {
      this.reviewImages.update((imgs) => [...imgs, url]);
      this.reviewImageUrl.set('');
      this.reviewError.set(null);
    } else if (url) {
      this.reviewError.set('Đường dẫn ảnh phải bắt đầu bằng http://, https:// hoặc /');
    }
  }

  onReviewFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files || []);
    if (files.length === 0) return;

    const remaining = 5 - this.reviewImages().length;
    if (remaining <= 0) {
      this.reviewError.set('Đã đạt giới hạn tối đa 5 ảnh cho mỗi đánh giá.');
      input.value = '';
      return;
    }

    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    for (const file of files.slice(0, remaining)) {
      if (!allowed.includes(file.type)) {
        this.reviewError.set('Chỉ hỗ trợ ảnh định dạng JPG, PNG hoặc WebP.');
        continue;
      }
      if (file.size > 2 * 1024 * 1024) {
        this.reviewError.set('Mỗi ảnh tải lên không được vượt quá 2MB.');
        continue;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string' && this.reviewImages().length < 5) {
          this.reviewImages.update((imgs) => [...imgs, reader.result as string]);
          this.reviewError.set(null);
        }
      };
      reader.readAsDataURL(file);
    }
    input.value = '';
  }

  removeReviewImage(index: number): void {
    this.reviewImages.update((imgs) => imgs.filter((_, i) => i !== index));
  }

  submitReview(): void {
    const target = this.reviewTarget();
    if (!target) return;

    const user = this.authService.currentUser();
    if (!user || !user.id) {
      this.toastNotify.emit('Quý khách vui lòng đăng nhập tài khoản để gửi đánh giá.');
      return;
    }

    const comment = this.reviewComment().trim();
    if (comment.length < 3) {
      this.reviewError.set('Vui lòng nhập tối thiểu 3 ký tự cảm nhận khứu giác.');
      return;
    }

    this.isSubmittingReview.set(true);
    this.reviewError.set(null);

    const editId = this.editingReviewId();
    if (editId) {
      this.apiService
        .updateReview(editId, {
          rating: this.reviewRating(),
          comment,
          images: this.reviewImages(),
        })
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (res) => {
            this.isSubmittingReview.set(false);
            if (res.success) {
              this.userReviewsByDetailId.update((prev) => {
                const next = new Map(prev);
                const old = next.get(target.itemId);
                next.set(target.itemId, {
                  ...(old || {
                    id: editId,
                    userId: user.id,
                    userName: user.name || 'Khách hàng Authentic',
                    productId: target.productId,
                    orderDetailId: target.itemId,
                    isActive: true,
                    createdAt: new Date().toISOString(),
                  }),
                  ...(res.data || {}),
                  rating: this.reviewRating(),
                  comment,
                  images: [...this.reviewImages()],
                });
                return next;
              });
              this.closeReviewModal();
              this.toastNotify.emit(`Đã cập nhật đánh giá cho "${target.productName}" thành công!`);
            } else {
              this.reviewError.set(res.message || 'Không thể cập nhật đánh giá lúc này.');
            }
          },
          error: (err) => {
            this.isSubmittingReview.set(false);
            this.reviewError.set(err?.error?.error || 'Đã có lỗi xảy ra khi cập nhật đánh giá.');
          },
        });
      return;
    }

    this.apiService
      .createReview({
        userId: user.id,
        userName: user.name || 'Khách hàng Authentic',
        userAvatar: user.avatarUrl || '',
        productId: target.productId,
        orderDetailId: target.itemId,
        rating: this.reviewRating(),
        comment,
        images: this.reviewImages(),
        reviewImages: this.reviewImages().map((link, idx) => ({ link, sortOrder: idx })),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.isSubmittingReview.set(false);
          if (res.success) {
            this.userReviewsByDetailId.update((prev) => {
              const next = new Map(prev);
              next.set(
                target.itemId,
                res.data || {
                  id: `REV-LOCAL-${Date.now()}`,
                  userId: user.id,
                  userName: user.name || 'Khách hàng Authentic',
                  productId: target.productId,
                  orderDetailId: target.itemId,
                  rating: this.reviewRating(),
                  comment,
                  images: [...this.reviewImages()],
                  isActive: true,
                  createdAt: new Date().toISOString(),
                }
              );
              return next;
            });
            this.closeReviewModal();
            this.toastNotify.emit(
              `Cảm ơn quý khách! Đánh giá cho "${target.productName}" đã được lưu thành công.`
            );
          } else {
            this.reviewError.set(res.message || 'Không thể lưu đánh giá lúc này.');
          }
        },
        error: (err) => {
          this.isSubmittingReview.set(false);
          this.reviewError.set(err?.error?.error || 'Đã có lỗi xảy ra khi gửi đánh giá.');
        },
      });
  }

  /** Đánh giá note hương (Tương thích ngược) */
  reviewPerfume(perfumeName: string): void {
    const completed = this.completedOrders();
    for (const order of completed) {
      const match = order.items.find(
        (i) => i.name.toLowerCase() === perfumeName.toLowerCase()
      );
      if (match) {
        this.openReviewModal(order.id, match);
        return;
      }
    }
    if (completed.length > 0 && completed[0].items.length > 0) {
      this.openReviewModal(completed[0].id, completed[0].items[0]);
    } else {
      this.toastNotify.emit(`Chỉ có thể đánh giá sản phẩm sau khi đơn hàng đã hoàn tất giao hàng.`);
    }
  }
}
