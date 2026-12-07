/**
 * @file pos-layout.component.ts
 * @description Khung Full-Viewport (100vh) tối giản cho trang bán hàng POS 1 màn hình duy nhất (/pos).
 * Toàn bộ thanh Header Barcode 60px và khu vực bán hàng được điều phối trực tiếp bởi PosTerminalComponent.
 */

import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-pos-layout',
  imports: [RouterOutlet],
  templateUrl: './pos-layout.component.html',
  styleUrl: './pos-layout.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PosLayoutComponent {}
