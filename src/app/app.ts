import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { RoleSwitcherComponent } from './shared/components/role-switcher/role-switcher.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RoleSwitcherComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {}
