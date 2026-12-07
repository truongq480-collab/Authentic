/**
 * @file location.service.ts
 * @description Service nạp và cache danh mục Đơn vị Hành chính Việt Nam 2 cấp (34 Tỉnh/Thành, 3.321 Phường/Xã)
 * từ file JSON tĩnh `/data/vietnam-locations.json`, có fallback tức thì sang `POST_MERGER_VIETNAM_LOCATIONS`.
 */

import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, of, take } from 'rxjs';
import { AdministrativeProvince } from '../models/location.model';
import { POST_MERGER_VIETNAM_LOCATIONS } from '../constants/vietnam-locations.constant';

@Injectable({
  providedIn: 'root',
})
export class LocationService {
  private readonly http = inject(HttpClient);
  private loaded = false;

  /** Danh sách Tỉnh/Thành và Phường/Xã trực thuộc */
  readonly provinces = signal<AdministrativeProvince[]>(POST_MERGER_VIETNAM_LOCATIONS);

  constructor() {
    this.loadLocations();
  }

  private loadLocations(): void {
    if (this.loaded) return;
    this.loaded = true;

    this.http
      .get<AdministrativeProvince[]>('/data/vietnam-locations.json')
      .pipe(
        take(1),
        catchError(() => of(null))
      )
      .subscribe((data) => {
        if (Array.isArray(data) && data.length > 0) {
          this.provinces.set(data);
        }
      });
  }
}
