import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';
import { UserRole } from './core/models/enums';
import { AuthLayoutComponent } from './layouts/auth-layout/auth-layout.component';
import { DashboardLayoutComponent } from './layouts/dashboard-layout/dashboard-layout.component';
import { PublicLayoutComponent } from './layouts/public-layout/public-layout.component';

export const routes: Routes = [
  {
    path: '',
    component: PublicLayoutComponent,
    children: [
      {
        path: '',
        loadComponent: () => import('./features/public/landing.component').then((m) => m.LandingComponent)
      },
      {
        path: 'about',
        loadComponent: () => import('./features/public/about.component').then((m) => m.AboutComponent)
      },
      {
        path: 'how-it-works',
        loadComponent: () => import('./features/public/how-it-works.component').then((m) => m.HowItWorksComponent)
      },
      {
        path: 'contact',
        loadComponent: () => import('./features/public/contact.component').then((m) => m.ContactComponent)
      }
    ]
  },
  {
    path: '',
    component: AuthLayoutComponent,
    children: [
      {
        path: 'login',
        loadComponent: () => import('./features/authentication/login.component').then((m) => m.LoginComponent)
      },
      {
        path: 'register',
        loadComponent: () => import('./features/authentication/register.component').then((m) => m.RegisterComponent)
      }
    ]
  },
  {
    path: '',
    component: DashboardLayoutComponent,
    canActivate: [authGuard],
    children: [
      {
        path: 'map',
        loadComponent: () =>
          import('./features/map/map-explorer.component').then((m) => m.MapExplorerComponent)
      },
      {
        path: 'complaints',
        loadComponent: () =>
          import('./features/complaints/complaints-page.component').then((m) => m.ComplaintsPageComponent)
      },
      {
        path: 'notifications',
        loadComponent: () =>
          import('./features/notifications/notifications-page.component').then((m) => m.NotificationsPageComponent)
      },
      {
        path: 'donor',
        canActivate: [roleGuard],
        data: { roles: [UserRole.Donor] },
        children: [
          {
            path: 'dashboard',
            loadComponent: () =>
              import('./features/donor/donor-dashboard.component').then((m) => m.DonorDashboardComponent)
          },
          {
            path: 'donations',
            loadComponent: () =>
              import('./features/donor/donor-donations.component').then((m) => m.DonorDonationsComponent)
          },
          {
            path: 'donations/new',
            loadComponent: () =>
              import('./features/donor/donor-donation-form.component').then((m) => m.DonorDonationFormComponent)
          },
          {
            path: 'donations/:donationId/edit',
            loadComponent: () =>
              import('./features/donor/donor-donation-form.component').then((m) => m.DonorDonationFormComponent)
          },
          {
            path: 'donations/:donationId',
            loadComponent: () =>
              import('./features/donor/donor-donation-detail.component').then((m) => m.DonorDonationDetailComponent)
          },
          {
            path: 'pickups',
            loadComponent: () =>
              import('./features/donor/donor-pickups.component').then((m) => m.DonorPickupsComponent)
          },
          {
            path: 'reports',
            loadComponent: () =>
              import('./features/reports/reports-page.component').then((m) => m.ReportsPageComponent)
          },
          {
            path: 'profile',
            loadComponent: () =>
              import('./features/donor/donor-profile.component').then((m) => m.DonorProfileComponent)
          }
        ]
      },
      {
        path: 'recipient',
        canActivate: [roleGuard],
        data: { roles: [UserRole.RecipientOrganization] },
        children: [
          {
            path: 'dashboard',
            loadComponent: () =>
              import('./features/recipient/recipient-dashboard.component').then((m) => m.RecipientDashboardComponent)
          },
          {
            path: 'explore',
            loadComponent: () =>
              import('./features/recipient/explore-donations.component').then((m) => m.ExploreDonationsComponent)
          },
          {
            path: 'donations/:donationId',
            loadComponent: () =>
              import('./features/recipient/recipient-donation-detail.component').then(
                (m) => m.RecipientDonationDetailComponent
              )
          },
          {
            path: 'requests',
            loadComponent: () =>
              import('./features/recipient/recipient-requests.component').then((m) => m.RecipientRequestsComponent)
          },
          {
            path: 'pickups',
            loadComponent: () =>
              import('./features/recipient/recipient-pickups.component').then((m) => m.RecipientPickupsComponent)
          },
          {
            path: 'reports',
            loadComponent: () =>
              import('./features/reports/reports-page.component').then((m) => m.ReportsPageComponent)
          },
          {
            path: 'profile',
            loadComponent: () =>
              import('./features/recipient/recipient-profile.component').then((m) => m.RecipientProfileComponent)
          }
        ]
      },
      {
        path: 'admin',
        canActivate: [roleGuard],
        data: { roles: [UserRole.Admin] },
        children: [
          {
            path: 'dashboard',
            loadComponent: () =>
              import('./features/admin/admin-dashboard.component').then((m) => m.AdminDashboardComponent)
          },
          {
            path: 'verifications',
            loadComponent: () =>
              import('./features/admin/admin-verifications.component').then((m) => m.AdminVerificationsComponent)
          },
          {
            path: 'operations',
            loadComponent: () =>
              import('./features/admin/admin-operations.component').then((m) => m.AdminOperationsComponent)
          },
          {
            path: 'users',
            loadComponent: () =>
              import('./features/admin/admin-users.component').then((m) => m.AdminUsersComponent)
          },
          {
            path: 'reports',
            loadComponent: () =>
              import('./features/reports/reports-page.component').then((m) => m.ReportsPageComponent)
          }
        ]
      }
    ]
  },
  { path: '**', redirectTo: '' }
];
