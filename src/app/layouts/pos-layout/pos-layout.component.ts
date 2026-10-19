import { Component, ChangeDetectionStrategy, signal, inject, OnInit, OnDestroy } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { PosCartService } from '../../core/services/pos-cart.service';

@Component({
  selector: 'app-pos-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './pos-layout.component.html',
  styleUrl: './pos-layout.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PosLayoutComponent implements OnInit, OnDestroy {
  private readonly posCartService = inject(PosCartService);

  readonly isOnline = this.posCartService.isOnline;
  readonly currentTime = signal<string>('');
  readonly cashierName = signal<string>('Lê Hoàng');
  readonly shiftCode = signal<string>('CA-SÁNG-01');
  readonly boutiqueLocation = signal<string>('Boutique Landmark 81');
  readonly heldOrderCount = signal<number>(2);

  private timerId: ReturnType<typeof setInterval> | null = null;

  ngOnInit(): void {
    this.updateClock();
    this.timerId = setInterval(() => this.updateClock(), 1000);
  }

  ngOnDestroy(): void {
    if (this.timerId) {
      clearInterval(this.timerId);
    }
  }

  private updateClock(): void {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const month = String(now.getMonth() + 1).padStart(2, '0');
    this.currentTime.set(`${hours}:${minutes}:${seconds} - ${day}/${month}/${now.getFullYear()}`);
  }
}
