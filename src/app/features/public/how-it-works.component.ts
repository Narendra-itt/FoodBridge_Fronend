import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-how-it-works-page',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container page-wrap">
      <div class="page-header">
        <div>
          <h1>How FoodBridge Works</h1>
          <p>A structured, food-safe workflow from surplus listing to verified handover.</p>
        </div>
        <a routerLink="/register" class="btn btn-primary">Create Account</a>
      </div>
      <div class="form-grid">
        <div class="card card-interactive">
          <h3>For Food Donors</h3>
          <p>Register your business, pass verification, add pickup locations, and publish surplus food with clear pickup deadlines.</p>
        </div>
        <div class="card card-interactive">
          <h3>For Recipient Organizations</h3>
          <p>Configure capacity, service radius, and collection capability; discover nearby listings and request quantities.</p>
        </div>
        <div class="card card-interactive">
          <h3>For Administrators</h3>
          <p>Verify organizations, enforce account status policies, and monitor rescued-food analytics across the platform.</p>
        </div>
      </div>
    </div>
  `,
  styles: [`.page-wrap { padding: 3rem 1.5rem; } h3 { margin-top: 0; } p { color: var(--fb-muted); font-size: 0.92rem; }`]
})
export class HowItWorksComponent {}
