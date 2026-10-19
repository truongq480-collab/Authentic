/**
 * @file categories-and-notes.component.ts
 * @description Quản lý Nhóm Hương Khứu Giác & Thư Viện Nốt Hương Kim Tự Tháp (Admin Categories & Fragrance Notes).
 */

import { Component, ChangeDetectionStrategy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

export interface ScentFamily {
  id: string;
  name: string;
  frenchName: string;
  description: string;
  colorCode: string;
  productCount: number;
  prominentNotes: string[];
}

export interface NoteLibraryItem {
  id: string;
  name: string;
  vietnameseName: string;
  pyramidTier: 'top' | 'heart' | 'base';
  scentFamily: string;
  usageCount: number;
}

@Component({
  selector: 'app-admin-categories-and-notes',
  imports: [CommonModule, FormsModule],
  templateUrl: './categories-and-notes.component.html',
  styleUrl: './categories-and-notes.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoriesAndNotesComponent {
  readonly activeTab = signal<'families' | 'pyramid' | 'concentrations'>('families');
  readonly toastMessage = signal<string | null>(null);

  // Olfactory Families
  readonly scentFamilies = signal<ScentFamily[]>([
    {
      id: 'woody',
      name: 'Gỗ Quý & Khói',
      frenchName: 'Boisé & Fumé',
      description: 'Hương gỗ đàn hương, tuyết tùng Atlas, cỏ hương bài và khói thuốc lá trầm mặc, sang trọng có chiều sâu.',
      colorCode: '#8c5e28',
      productCount: 18,
      prominentNotes: ['Gỗ đàn hương', 'Tuyết tùng Virginia', 'Cỏ hương bài Vetiver', 'Trầm hương Oud'],
    },
    {
      id: 'amber',
      name: 'Hổ Phách & Vani',
      frenchName: 'Ambré & Gourmand',
      description: 'Hợp âm nồng ấm, ngọt ngào quyến rũ từ hổ phách xám, vani Bourbon và hạnh nhân đắng gợi cảm.',
      colorCode: '#cca730',
      productCount: 14,
      prominentNotes: ['Hổ phách xám', 'Vani Bourbon', 'Hạnh nhân đắng', 'Đậu Tonka'],
    },
    {
      id: 'liquor',
      name: 'Rượu Liqueur & Cognac',
      frenchName: 'Les Liqueurs & Cuir',
      description: 'Hương say đắm của rượu Cognac ủ thùng sồi Pháp, xì gà Cuba và da thuộc cổ điển.',
      colorCode: '#615e5b',
      productCount: 8,
      prominentNotes: ['Rượu Cognac', 'Gỗ sồi ủ men', 'Rượu Rum đen', 'Da thuộc thuộc thảo mộc'],
    },
    {
      id: 'floral',
      name: 'Hoa Trắng & Xạ Hương',
      frenchName: 'Floral Blanc & Musc',
      description: 'Thanh khiết, kiêu kỳ với hoa nhài Grandiflorum, hoa huệ trắng và xạ hương tơ lụa.',
      colorCode: '#837568',
      productCount: 12,
      prominentNotes: ['Hoa nhài Ai Cập', 'Hoa huệ trắng Grasse', 'Xạ hương sạch', 'Aldehyde'],
    },
    {
      id: 'citrus',
      name: 'Cam Chanh & Biển',
      frenchName: 'Hespéridé & Marin',
      description: 'Tươi mát, tràn đầy sinh khí từ cam Bergamot Calabria, bưởi chùm và khoáng chất biển Địa Trung Hải.',
      colorCode: '#aa7b41',
      productCount: 9,
      prominentNotes: ['Cam Bergamot Calabria', 'Chanh vàng Amalfi', 'Bưởi chùm', 'Gió biển khoáng đạt'],
    },
  ]);

  // Notes Library
  readonly notesList = signal<NoteLibraryItem[]>([
    { id: 'n-1', name: 'Bergamot Calabria', vietnameseName: 'Cam Bergamot', pyramidTier: 'top', scentFamily: 'Cam Chanh & Biển', usageCount: 22 },
    { id: 'n-2', name: 'Bitter Almond', vietnameseName: 'Hạnh nhân đắng', pyramidTier: 'top', scentFamily: 'Hổ Phách & Vani', usageCount: 15 },
    { id: 'n-3', name: 'Cognac Accord', vietnameseName: 'Rượu Cognac sồi', pyramidTier: 'heart', scentFamily: 'Rượu Liqueur & Cognac', usageCount: 18 },
    { id: 'n-4', name: 'Grasse Jasmine', vietnameseName: 'Hoa nhài Grasse', pyramidTier: 'heart', scentFamily: 'Hoa Trắng & Xạ Hương', usageCount: 26 },
    { id: 'n-5', name: 'Mysore Sandalwood', vietnameseName: 'Đàn hương Mysore', pyramidTier: 'base', scentFamily: 'Gỗ Quý & Khói', usageCount: 31 },
    { id: 'n-6', name: 'Bourbon Vanilla', vietnameseName: 'Vani Bourbon', pyramidTier: 'base', scentFamily: 'Hổ Phách & Vani', usageCount: 28 },
    { id: 'n-7', name: 'Ambergris Crystal', vietnameseName: 'Hổ phách xám', pyramidTier: 'base', scentFamily: 'Hổ Phách & Vani', usageCount: 19 },
    { id: 'n-8', name: 'Cambodian Oud', vietnameseName: 'Trầm hương Campuchia', pyramidTier: 'base', scentFamily: 'Gỗ Quý & Khói', usageCount: 12 },
  ]);

  setTab(tab: 'families' | 'pyramid' | 'concentrations'): void {
    this.activeTab.set(tab);
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => this.toastMessage.set(null), 3000);
  }
}
