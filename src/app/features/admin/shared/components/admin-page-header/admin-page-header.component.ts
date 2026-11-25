/**
 * @file admin-page-header.component.ts
 * @description Presentational Header dùng chung cho toàn bộ các phân hệ Admin (đồng bộ H1 26px).
 */

import { Component, ChangeDetectionStrategy, input } from '@angular/core';

@Component({
  selector: 'app-admin-page-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="adm-header">
      <div>
        <h1 class="adm-header__title">{{ title() }}</h1>
        @if (subtitle()) {
          <p class="adm-header__subtitle">{{ subtitle() }}</p>
        }
      </div>
      <div class="adm-header__actions">
        <ng-content />
      </div>
    </header>
  `,
})
export class AdminPageHeaderComponent {
  readonly title = input.required<string>();
  readonly subtitle = input<string>('');
}
