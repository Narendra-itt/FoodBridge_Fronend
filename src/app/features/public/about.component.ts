import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-about-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container page-wrap">
      <div class="card hero-about">
        <span class="tag">Our Mission</span>
        <h1>About FoodBridge</h1>
        <p>
          FoodBridge is a role-based food rescue and donation coordination platform built to connect hospitality
          businesses, caterers, and food providers with verified NGOs, shelters, and community kitchens.
        </p>
        <p>
          By pairing configurable food-safety holding windows with atomic quantity reservations, dual handover
          confirmations, and transparent analytics, FoodBridge ensures surplus food reaches communities safely.
        </p>
      </div>
    </div>
  `,
  styles: [`
    .page-wrap { padding: 3rem 1.5rem; }
    .hero-about { max-width: 820px; margin: 0 auto; }
    .tag { font-size: 0.76rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--fb-secondary); }
    h1 { margin: 0.4rem 0 1rem; font-size: 1.85rem; }
    p { color: var(--fb-text-secondary); font-size: 0.98rem; line-height: 1.7; }
  `]
})
export class AboutComponent {}
