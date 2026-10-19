import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, NavigationEnd, RouterLink } from '@angular/router';
import { filter } from 'rxjs';

export type UserRoleMode = 'client' | 'pos' | 'admin';

@Component({
  selector: 'app-role-switcher',
  imports: [RouterLink],
  templateUrl: './role-switcher.component.html',
  styleUrl: './role-switcher.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoleSwitcherComponent {
  private readonly router = inject(Router);

  readonly currentRole = signal<UserRoleMode>('client');
  readonly isCollapsed = signal<boolean>(false);

  constructor() {
    this.updateRoleFromUrl(this.router.url);

    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed()
      )
      .subscribe((event) => {
        this.updateRoleFromUrl(event.urlAfterRedirects);
      });
  }

  toggleCollapsed(): void {
    this.isCollapsed.update((v) => !v);
  }

  private updateRoleFromUrl(url: string): void {
    if (url.startsWith('/pos')) {
      this.currentRole.set('pos');
    } else if (url.startsWith('/admin')) {
      this.currentRole.set('admin');
    } else {
      this.currentRole.set('client');
    }
  }
}
