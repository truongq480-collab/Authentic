/**
 * @file admin-layout.component.ts
 * @description Layout Shell chuẩn cho Không Gian Quản Trị & Phòng Lab Atelier (Admin Portal Shell).
 * Cung cấp Sidebar định tuyến 8 phân hệ, Topbar tìm kiếm nhanh, hiển thị Sommelier phụ trách và router-outlet.
 */

import { Component, ChangeDetectionStrategy, signal } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { NgOptimizedImage } from '@angular/common';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, NgOptimizedImage],
  templateUrl: './admin-layout.component.html',
  styleUrl: './admin-layout.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:keydown)': 'handleGlobalKeydown($event)',
  },
})
export class AdminLayoutComponent {
  readonly pendingDecantCount = signal<number>(14);
  readonly flaconAlertCount = signal<number>(4);
  readonly adminUser = signal<string>('Ngọc Trâm');
  readonly adminRole = signal<string>('Senior Sommelier');
  readonly isSidebarCollapsed = signal<boolean>(false);
  readonly isDarkMode = signal<boolean>(false);

  toggleSidebar(): void {
    this.isSidebarCollapsed.update((v) => !v);
  }

  toggleDarkMode(): void {
    this.isDarkMode.update((v) => !v);
  }

  /**
   * Phím tắt điều khiển thanh điều hướng chuẩn thao tác năng suất cao (Linear/VSCode)
   * Ctrl + B hoặc Cmd + B để ẩn / hiện Mini-Sidebar.
   */
  handleGlobalKeydown(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'b') {
      const activeEl = document.activeElement;
      // Tránh cướp phím tắt khi người dùng đang nhập liệu trong ô input hoặc textarea
      if (activeEl instanceof HTMLInputElement || activeEl instanceof HTMLTextAreaElement) {
        return;
      }
      event.preventDefault();
      this.toggleSidebar();
    }
  }
}
