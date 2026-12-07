/**
 * @file addresses.component.ts
 * @description Quản lý Sổ Địa Chỉ Giao Hàng & Điểm Hẹn Trải Nghiệm Salon Privé của Thượng Khách VIP.
 * Hỗ trợ tạo mới, chỉnh sửa, chọn địa chỉ mặc định, lưu ý nhiệt độ bảo quản lạnh và đặt lịch nhận tại boutique.
 */

import { Component, ChangeDetectionStrategy, inject, signal, computed, input, output, ElementRef, viewChild, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { take, catchError, of } from 'rxjs';
import { environment } from '../../../../../environments/environment';
import { UserProfile } from '../../../../core/services/auth.service';
import { StorageService } from '../../../../core/services/storage.service';
import { UserAddressItem, AddressType } from '../../models/profile.model';
import { ServerShippingAddressDto } from '../../../../core/models/user.model';

export interface SalonPickupBooking {
  salonName: string;
  salonAddress: string;
  appointmentDate: string;
  timeSlot: string;
  sommelierPreference: string;
  customerNote: string;
}

@Component({
  selector: 'app-profile-addresses',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './addresses.component.html',
  styleUrl: './addresses.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddressesComponent {
  private readonly fb = inject(FormBuilder);
  private readonly storage = inject(StorageService);
  private readonly http = inject(HttpClient);

  // Inputs & Outputs
  readonly currentUser = input<UserProfile | null>(null);
  readonly editAddress = output<void>();
  readonly toastNotify = output<string>();

  // Element reference to scroll to form
  readonly formSection = viewChild<ElementRef<HTMLElement>>('formSectionRef');

  // Address List Signal with initial Haute Parfumerie data
  readonly addresses = signal<UserAddressItem[]>([]);

  constructor() {
    effect(() => {
      const user = this.currentUser();
      const key = user ? `authentic_user_addresses_${user.id}` : 'authentic_user_addresses';
      const loaded = this.storage.getItem<UserAddressItem[]>(key, []);
      this.addresses.set(loaded);

      // Tự động đồng bộ với MongoDB qua REST API (Bảng 1.2 ERD: shipping_address)
      if (user && user.id) {
        this.http
          .get<{ success: boolean; data: ServerShippingAddressDto[] }>(
            `${environment.apiUrl}/shipping-addresses`
          )
          .pipe(take(1), catchError(() => of(null)))
          .subscribe((res) => {
            if (res && res.success && Array.isArray(res.data)) {
              const mapped: UserAddressItem[] = res.data.map((d) => ({
                id: d.id,
                recipientName: d.receiverName || d.recipientName || '',
                phone: d.receiverPhone || d.phone || '',
                province: d.province || '',
                district: d.district || '',
                ward: d.ward || '',
                streetAddress: d.streetAddress || '',
                fullAddress: d.receiverAddress || d.fullAddress || '',
                addressType: (d.addressType as AddressType) || 'home',
                isDefault: d.isDefault ?? false,
                isVerified: true,
              }));
              this.addresses.set(mapped);
              this.saveAddresses();
            }
          });
      }
    });
  }

  private getStorageKey(): string {
    const user = this.currentUser();
    return user ? `authentic_user_addresses_${user.id}` : 'authentic_user_addresses';
  }

  private saveAddresses(): void {
    this.storage.setItem(this.getStorageKey(), this.addresses());
  }

  // UI state signals
  readonly isFormOpen = signal<boolean>(false);
  readonly editingAddressId = signal<string | null>(null);
  readonly isSalonBookingModalOpen = signal<boolean>(false);
  readonly selectedSalon = signal<UserAddressItem | null>(null);

  // Administrative selection signals for location cascades
  readonly selectedProvince = signal<string>('TP. Hồ Chí Minh');
  readonly selectedDistrict = signal<string>('Quận 1');

  // Location data maps
  readonly provinces = ['TP. Hồ Chí Minh', 'Hà Nội', 'Đà Nẵng', 'Hải Phòng'];

  readonly districtsMap: Record<string, string[]> = {
    'TP. Hồ Chí Minh': ['Quận 1', 'Quận 3', 'TP. Thủ Đức (Quận 2)', 'Quận 7', 'Quận Bình Thạnh', 'Quận Phú Nhuận'],
    'Hà Nội': ['Quận Hoàn Kiếm', 'Quận Ba Đình', 'Quận Tây Hồ', 'Quận Cầu Giấy', 'Quận Đống Đa'],
    'Đà Nẵng': ['Quận Hải Châu', 'Quận Sơn Trà', 'Quận Ngũ Hành Sơn'],
    'Hải Phòng': ['Quận Hồng Bàng', 'Quận Ngô Quyền', 'Quận Lê Chân'],
  };

  readonly wardsMap: Record<string, string[]> = {
    'Quận 1': ['Phường Bến Nghé', 'Phường Bến Thành', 'Phường Đa Kao', 'Phường Tân Định', 'Phường Phạm Ngũ Lão'],
    'Quận 3': ['Phường Võ Thị Sáu', 'Phường 1', 'Phường 2', 'Phường 3', 'Phường 4'],
    'TP. Thủ Đức (Quận 2)': ['Phường An Phú', 'Phường Thảo Điền', 'Phường An Khánh', 'Phường Bình An'],
    'Quận 7': ['Phường Tân Phong', 'Phường Tân Phú', 'Phường Phú Mỹ', 'Phường Tân Thuận Đông'],
    'Quận Bình Thạnh': ['Phường 19', 'Phường 22', 'Phường 25'],
    'Quận Phú Nhuận': ['Phường 1', 'Phường 2', 'Phường 7'],
    'Quận Hoàn Kiếm': ['Phường Tràng Tiền', 'Phường Lý Thái Tổ', 'Phường Hàng Bạc', 'Phường Cửa Nam'],
    'Quận Ba Đình': ['Phường Điện Biên', 'Phường Quán Thánh', 'Phường Kim Mã'],
    'Quận Tây Hồ': ['Phường Quảng An', 'Phường Xuân La', 'Phường Yên Phụ'],
    'Quận Cầu Giấy': ['Phường Dịch Vọng', 'Phường Yên Hòa', 'Phường Trung Hòa'],
    'Quận Đống Đa': ['Phường Ô Chợ Dừa', 'Phường Láng Hạ', 'Phường Cát Linh'],
    'Quận Hải Châu': ['Phường Thạch Thang', 'Phường Hải Châu I', 'Phường Bình Thuận'],
    'Quận Sơn Trà': ['Phường An Hải Bắc', 'Phường Phước Mỹ'],
    'Quận Ngũ Hành Sơn': ['Phường Khuê Mỹ', 'Phường Mỹ An'],
    'Quận Hồng Bàng': ['Phường Minh Khai', 'Phường Hoàng Văn Thụ'],
    'Quận Ngô Quyền': ['Phường Lạc Viên', 'Phường Cầu Đất'],
    'Quận Lê Chân': ['Phường An Biên', 'Phường Trại Cau'],
  };

  readonly currentDistricts = computed(() => {
    return this.districtsMap[this.selectedProvince()] || ['Quận 1'];
  });

  readonly currentWards = computed(() => {
    return this.wardsMap[this.selectedDistrict()] || ['Phường Bến Nghé'];
  });

  // Reactive Address Form
  readonly addressForm: FormGroup = this.fb.group({
    recipientName: ['', [Validators.required, Validators.minLength(2)]],
    phone: ['', [Validators.required, Validators.pattern(/^[0-9+() -]{9,15}$/)]],
    province: ['TP. Hồ Chí Minh', [Validators.required]],
    district: ['Quận 1', [Validators.required]],
    ward: ['Phường Bến Nghé', [Validators.required]],
    streetAddress: ['', [Validators.required, Validators.minLength(5)]],
    handlingInstructions: [''],
    addressType: ['home', [Validators.required]],
    isDefault: [false],
  });

  // Salon Privé Booking Form
  readonly bookingForm: FormGroup = this.fb.group({
    appointmentDate: ['2025-05-24', [Validators.required]],
    timeSlot: ['15:30', [Validators.required]],
    sommelierPreference: ['Jean-Paul Vũ (Master Grasse)', [Validators.required]],
    customerNote: ['Chuẩn bị mẫu thử các nốt hương Oud & Hoa Huệ Trắng vô trùng trước khi chiết.'],
  });

  // Computed helper for active address count
  readonly activeDeliveryCount = computed(() => {
    return this.addresses().filter(a => !a.isSalonPickup).length;
  });

  /**
   * Thay đổi Tỉnh / Thành phố
   */
  onProvinceChange(event: Event): void {
    const val = (event.target as HTMLSelectElement).value;
    this.selectedProvince.set(val);
    const firstDistrict = this.districtsMap[val]?.[0] || '';
    this.selectedDistrict.set(firstDistrict);
    const firstWard = this.wardsMap[firstDistrict]?.[0] || '';

    this.addressForm.patchValue({
      province: val,
      district: firstDistrict,
      ward: firstWard,
    });
  }

  /**
   * Thay đổi Quận / Huyện
   */
  onDistrictChange(event: Event): void {
    const val = (event.target as HTMLSelectElement).value;
    this.selectedDistrict.set(val);
    const firstWard = this.wardsMap[val]?.[0] || '';

    this.addressForm.patchValue({
      district: val,
      ward: firstWard,
    });
  }

  /**
   * Mở form thêm địa chỉ mới
   */
  openAddAddressForm(): void {
    this.editingAddressId.set(null);
    this.selectedProvince.set('TP. Hồ Chí Minh');
    this.selectedDistrict.set('Quận 1');

    this.addressForm.reset({
      recipientName: this.currentUser()?.name || '',
      phone: this.currentUser()?.phone || '',
      province: 'TP. Hồ Chí Minh',
      district: 'Quận 1',
      ward: 'Phường Bến Nghé',
      streetAddress: '',
      handlingInstructions: '',
      addressType: 'home',
      isDefault: false,
    });

    this.isFormOpen.set(true);
    this.scrollToForm();
  }

  /**
   * Mở form chỉnh sửa địa chỉ
   */
  openEditAddressForm(addr: UserAddressItem): void {
    if (addr.isSalonPickup) {
      this.toastNotify.emit('Điểm Salon Privé là chi nhánh độc quyền cố định của L\'Élixir.');
      return;
    }

    this.editingAddressId.set(addr.id);
    this.selectedProvince.set(addr.province);
    this.selectedDistrict.set(addr.district);

    this.addressForm.patchValue({
      recipientName: addr.recipientName,
      phone: addr.phone.replace(/\*/g, '9'),
      province: addr.province,
      district: addr.district,
      ward: addr.ward,
      streetAddress: addr.streetAddress,
      handlingInstructions: addr.handlingInstructions || '',
      addressType: addr.addressType,
      isDefault: addr.isDefault,
    });

    this.isFormOpen.set(true);
    this.scrollToForm();
  }

  /**
   * Hủy bỏ thao tác form
   */
  cancelForm(): void {
    this.isFormOpen.set(false);
    this.editingAddressId.set(null);
  }

  /**
   * Lưu địa chỉ (Thêm mới hoặc Cập nhật)
   */
  saveAddress(): void {
    if (this.addressForm.invalid) {
      this.addressForm.markAllAsTouched();
      this.toastNotify.emit('Vui lòng điền đầy đủ các thông tin địa chỉ bắt buộc (*).');
      return;
    }

    const formVal = this.addressForm.value;
    const fullAddr = `${formVal.streetAddress}, ${formVal.ward}, ${formVal.district}, ${formVal.province}`;
    const targetId = this.editingAddressId();
    const willBeDefault = formVal.isDefault;

    let tempNewId: string | null = null;
    if (targetId) {
      // Update existing address
      this.addresses.update(list =>
        list.map(addr => {
          if (addr.id === targetId) {
            return {
              ...addr,
              recipientName: formVal.recipientName,
              phone: formVal.phone,
              province: formVal.province,
              district: formVal.district,
              ward: formVal.ward,
              streetAddress: formVal.streetAddress,
              fullAddress: fullAddr,
              addressType: formVal.addressType as AddressType,
              isDefault: willBeDefault,
              handlingInstructions: formVal.handlingInstructions || undefined,
            };
          }
          if (willBeDefault) {
            return { ...addr, isDefault: false };
          }
          return addr;
        })
      );
      this.toastNotify.emit('Đã cập nhật địa chỉ giao hàng thành công!');
    } else {
      // Add new address (temporary ID will be swapped with real MongoDB ID upon POST response)
      tempNewId = `addr-user-${Date.now()}`;
      const newAddress: UserAddressItem = {
        id: tempNewId,
        recipientName: formVal.recipientName,
        phone: formVal.phone,
        province: formVal.province,
        district: formVal.district,
        ward: formVal.ward,
        streetAddress: formVal.streetAddress,
        fullAddress: fullAddr,
        addressType: formVal.addressType as AddressType,
        isDefault: willBeDefault || this.activeDeliveryCount() === 0,
        isVerified: true,
        handlingInstructions: formVal.handlingInstructions || undefined,
      };

      this.addresses.update(list => {
        let updatedList = newAddress.isDefault ? list.map(a => ({ ...a, isDefault: false })) : [...list];
        // Insert new user address before the Salon pickup point
        const salonIndex = updatedList.findIndex(a => a.isSalonPickup);
        if (salonIndex >= 0) {
          updatedList.splice(salonIndex, 0, newAddress);
          return updatedList;
        }
        return [...updatedList, newAddress];
      });
      this.toastNotify.emit('Đã thêm địa chỉ giao hàng mới vào Sổ địa chỉ!');
    }

    this.saveAddresses();
    this.isFormOpen.set(false);
    this.editingAddressId.set(null);

    // Đồng bộ lên máy chủ MongoDB (Bảng 1.2 ERD: shipping_address)
    const user = this.currentUser();
    if (user && user.id) {
      const payload = {
        receiverName: formVal.recipientName,
        receiverPhone: formVal.phone,
        receiverAddress: fullAddr,
        province: formVal.province,
        district: formVal.district,
        ward: formVal.ward,
        streetAddress: formVal.streetAddress,
        addressType: formVal.addressType,
        isDefault: willBeDefault,
      };

      if (targetId) {
        this.http
          .put<{ success: boolean; data: ServerShippingAddressDto }>(
            `${environment.apiUrl}/shipping-addresses/${targetId}`,
            payload
          )
          .pipe(take(1), catchError(() => of(null)))
          .subscribe();
      } else {
        const createdTempId = tempNewId;
        this.http
          .post<{ success: boolean; data: ServerShippingAddressDto }>(
            `${environment.apiUrl}/shipping-addresses`,
            payload
          )
          .pipe(take(1), catchError(() => of(null)))
          .subscribe((res) => {
            if (res?.success && res.data?.id && createdTempId) {
              this.addresses.update((list) =>
                list.map((a) =>
                  a.id === createdTempId
                    ? { ...a, id: res.data.id, isDefault: res.data.isDefault ?? a.isDefault }
                    : a
                )
              );
              this.saveAddresses();
            }
          });
      }
    }
  }

  /**
   * Đặt địa chỉ làm mặc định
   */
  setDefaultAddress(id: string): void {
    this.addresses.update(list =>
      list.map(addr => ({
        ...addr,
        isDefault: addr.id === id,
      }))
    );
    this.saveAddresses();
    this.toastNotify.emit('Đã đặt địa chỉ làm mặc định cho các đơn hàng tiếp theo.');

    // Đồng bộ đặt mặc định lên máy chủ MongoDB
    const user = this.currentUser();
    if (user && user.id) {
      this.http
        .patch<{ success: boolean }>(
          `${environment.apiUrl}/shipping-addresses/${id}/default`,
          {}
        )
        .pipe(take(1), catchError(() => of(null)))
        .subscribe();
    }
  }

  /**
   * Xóa địa chỉ
   */
  deleteAddress(id: string, name: string): void {
    if (confirm(`Quý khách có chắc chắn muốn xóa địa chỉ "${name}" khỏi Sổ địa chỉ?`)) {
      this.addresses.update(list => list.filter(a => a.id !== id));
      this.saveAddresses();
      this.toastNotify.emit('Đã xóa địa chỉ thành công.');

      // Đồng bộ xóa trên máy chủ MongoDB
      const user = this.currentUser();
      if (user && user.id) {
        this.http
          .delete<{ success: boolean }>(
            `${environment.apiUrl}/shipping-addresses/${id}`
          )
          .pipe(take(1), catchError(() => of(null)))
          .subscribe();
      }
    }
  }

  /**
   * Mở modal đặt lịch thử mùi & lấy hàng trực tiếp tại Salon Privé
   */
  openSalonBookingModal(salon: UserAddressItem): void {
    this.selectedSalon.set(salon);
    this.isSalonBookingModalOpen.set(true);
  }

  /**
   * Đóng modal đặt lịch Salon
   */
  closeSalonBookingModal(): void {
    this.isSalonBookingModalOpen.set(false);
    this.selectedSalon.set(null);
  }

  /**
   * Xác nhận đặt lịch Salon Privé
   */
  confirmSalonBooking(): void {
    const booking = this.bookingForm.value;
    this.closeSalonBookingModal();
    this.toastNotify.emit(
      `Đặt lịch hẹn thành công lúc ${booking.timeSlot} ngày ${booking.appointmentDate} tại ${this.selectedSalon()?.recipientName || 'Salon Privé'}. Chuyên gia Jean-Paul Vũ sẽ liên hệ xác nhận!`
    );
  }

  /**
   * Cuộn mượt mà đến form
   */
  private scrollToForm(): void {
    setTimeout(() => {
      this.formSection()?.nativeElement?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  }
}
