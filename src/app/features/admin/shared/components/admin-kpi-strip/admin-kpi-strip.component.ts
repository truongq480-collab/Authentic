/**
 * @file admin-kpi-strip.component.ts
 * @description Presentational 4-column KPI Strip dùng chung cho các màn hình Admin.
 */

import { Component, ChangeDetectionStrategy, input } from '@angular/core';

export interface AdminKpiItem {
  label: string;
  value: string | number;
  hint?: string;
  icon: string;
}

@Component({
  selector: 'app-admin-kpi-strip',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="adm-kpi-grid" [attr.aria-label]="ariaLabel()">
      @for (item of items(); track item.label) {
        <article class="adm-kpi">
          <div>
            <p class="adm-kpi__label">{{ item.label }}</p>
            <p class="adm-kpi__value">{{ item.value }}</p>
            @if (item.hint) {
              <p class="adm-kpi__hint">{{ item.hint }}</p>
            }
          </div>
          <span class="adm-kpi__icon" aria-hidden="true">
            <span class="material-symbols-outlined" aria-hidden="true">{{ item.icon }}</span>
          </span>
        </article>
      }
    </section>
  `,
})
export class AdminKpiStripComponent {
  readonly items = input.required<AdminKpiItem[]>();
  readonly ariaLabel = input<string>('Chỉ số tổng quan');
}
