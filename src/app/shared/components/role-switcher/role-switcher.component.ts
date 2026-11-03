import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';

export type UserRoleMode = 'client' | 'pos' | 'admin';

@Component({
  selector: 'app-role-switcher',
  imports: [],
  templateUrl: './role-switcher.component.html',
  styleUrl: './role-switcher.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoleSwitcherComponent {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);

  readonly currentRole = signal<UserRoleMode>('client');
  readonly isCollapsed = signal<boolean>(true);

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

  switchToRole(role: UserRoleMode, targetPath: string): void {
    if (role === 'admin') {
      this.authService
        .login({ identifier: 'admin@authentic.vn', password: 'Authentic@2026' })
        .subscribe(() => {
          this.router.navigateByUrl(targetPath);
        });
    } else if (role === 'pos') {
      this.authService
        .login({ identifier: 'pos@authentic.vn', password: 'Authentic@2026' })
        .subscribe(() => {
          this.router.navigateByUrl(targetPath);
        });
    } else if (role === 'client') {
      this.authService.logout();
      this.router.navigateByUrl(targetPath);
    }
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
