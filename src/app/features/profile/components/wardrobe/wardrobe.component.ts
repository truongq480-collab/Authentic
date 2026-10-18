/**
 * @file wardrobe.component.ts
 * @description Component quản lý Tủ Hương Cá Nhân (Fragrance Wardrobe) của Thượng Khách.
 */

import { Component, ChangeDetectionStrategy, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { WardrobeItem } from '../../profile.types';

@Component({
  selector: 'app-profile-wardrobe',
  imports: [CommonModule],
  templateUrl: './wardrobe.component.html',
  styleUrl: './wardrobe.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WardrobeComponent {
  readonly items = input<WardrobeItem[]>([
    {
      id: 'w-1',
      name: 'Baccarat Rouge 540 Extrait',
      brand: 'Maison Francis Kurkdjian • 10ml',
      spec: 'Ống chiết lab vô trùng',
      acquiredDate: 'Sở hữu từ 10/2024',
    },
    {
      id: 'w-2',
      name: 'Santal 33 Eau de Parfum',
      brand: 'Le Labo • 10ml',
      spec: 'Nắp nam châm hít',
      acquiredDate: 'Sở hữu từ 08/2024',
    },
    {
      id: 'w-3',
      name: 'Aventus Eau de Parfum',
      brand: 'Creed • 100ml Fullbox',
      spec: 'Chai gốc nguyên seal',
      acquiredDate: 'Sở hữu từ 05/2024',
    },
  ]);
}
