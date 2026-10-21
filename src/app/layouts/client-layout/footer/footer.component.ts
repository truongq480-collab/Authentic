import { Component, ChangeDetectionStrategy, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { NgOptimizedImage } from '@angular/common';

@Component({
  selector: 'app-footer',
  imports: [RouterLink, FormsModule, NgOptimizedImage],
  templateUrl: './footer.component.html',
  styleUrl: './footer.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FooterComponent {
  readonly currentYear = new Date().getFullYear();
  readonly newsletterEmail = signal<string>('');
  readonly newsletterSubscribed = signal<boolean>(false);

  onSubscribeNewsletter(): void {
    if (this.newsletterEmail().trim()) {
      this.newsletterSubscribed.set(true);
    }
  }
}
