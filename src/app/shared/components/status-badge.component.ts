import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import {
  AccountStatus,
  DonationRequestStatus,
  DonationStatus,
  PickupStatus,
  UserRole,
  VerificationStatus
} from '../../core/models/enums';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="badge" [class]="badgeClass">{{ label }}</span>`,
  styles: [`
    .badge {
      display: inline-flex;
      align-items: center;
      padding: 0.25rem 0.65rem;
      border-radius: 9999px;
      font-size: 0.75rem;
      font-weight: 600;
      letter-spacing: 0.01em;
      white-space: nowrap;
    }
    .badge-green { background: #dcfce7; color: #166534; }
    .badge-amber { background: #fef3c7; color: #92400e; }
    .badge-red { background: #fee2e2; color: #991b1b; }
    .badge-blue { background: #dbeafe; color: #1e40af; }
    .badge-gray { background: #f3f4f6; color: #374151; }
  `]
})
export class StatusBadgeComponent {
  @Input({ required: true }) label = '';
  @Input() tone: 'green' | 'amber' | 'red' | 'blue' | 'gray' = 'gray';

  get badgeClass(): string {
    return `badge-${this.tone}`;
  }

  static forDonationStatus(status: DonationStatus): { label: string; tone: 'green' | 'amber' | 'red' | 'blue' | 'gray' } {
    switch (status) {
      case DonationStatus.Draft: return { label: 'Draft', tone: 'gray' };
      case DonationStatus.Available: return { label: 'Available', tone: 'green' };
      case DonationStatus.PartiallyReserved: return { label: 'Partially Reserved', tone: 'blue' };
      case DonationStatus.FullyReserved: return { label: 'Fully Reserved', tone: 'amber' };
      case DonationStatus.AwaitingPickup: return { label: 'Awaiting Pickup', tone: 'blue' };
      case DonationStatus.Completed: return { label: 'Completed', tone: 'green' };
      case DonationStatus.Paused: return { label: 'Paused', tone: 'amber' };
      case DonationStatus.Cancelled: return { label: 'Cancelled', tone: 'red' };
      case DonationStatus.Expired: return { label: 'Expired', tone: 'red' };
      case DonationStatus.Rejected: return { label: 'Rejected', tone: 'red' };
      case DonationStatus.Closed: return { label: 'Closed', tone: 'gray' };
      default: return { label: 'Unknown', tone: 'gray' };
    }
  }

  static forRequestStatus(status: DonationRequestStatus): { label: string; tone: 'green' | 'amber' | 'red' | 'blue' | 'gray' } {
    switch (status) {
      case DonationRequestStatus.Pending: return { label: 'Pending', tone: 'amber' };
      case DonationRequestStatus.Accepted: return { label: 'Accepted', tone: 'green' };
      case DonationRequestStatus.PartiallyAccepted: return { label: 'Partially Accepted', tone: 'blue' };
      case DonationRequestStatus.AwaitingPickup: return { label: 'Awaiting Pickup', tone: 'blue' };
      case DonationRequestStatus.Completed: return { label: 'Completed', tone: 'green' };
      case DonationRequestStatus.Declined: return { label: 'Declined', tone: 'red' };
      case DonationRequestStatus.Cancelled: return { label: 'Cancelled', tone: 'gray' };
      case DonationRequestStatus.Expired: return { label: 'Expired', tone: 'red' };
      case DonationRequestStatus.NoShow: return { label: 'No-Show', tone: 'red' };
      case DonationRequestStatus.Disputed: return { label: 'Disputed', tone: 'red' };
      default: return { label: 'Unknown', tone: 'gray' };
    }
  }

  static forVerificationStatus(status: VerificationStatus): { label: string; tone: 'green' | 'amber' | 'red' } {
    switch (status) {
      case VerificationStatus.Approved: return { label: 'Approved', tone: 'green' };
      case VerificationStatus.Rejected: return { label: 'Rejected', tone: 'red' };
      default: return { label: 'Pending Verification', tone: 'amber' };
    }
  }

  static forAccountStatus(status: AccountStatus): { label: string; tone: 'green' | 'amber' | 'red' } {
    switch (status) {
      case AccountStatus.Active: return { label: 'Active', tone: 'green' };
      case AccountStatus.Rejected: return { label: 'Rejected', tone: 'red' };
      case AccountStatus.Suspended: return { label: 'Suspended', tone: 'red' };
      default: return { label: 'Pending Verification', tone: 'amber' };
    }
  }

  static forRole(role: UserRole): string {
    switch (role) {
      case UserRole.Donor: return 'Donor';
      case UserRole.RecipientOrganization: return 'Recipient Organization';
      case UserRole.Admin: return 'Administrator';
      case UserRole.Volunteer: return 'Volunteer';
      default: return 'User';
    }
  }

  static forPickupStatus(status: PickupStatus): string {
    return PickupStatus[status] ?? 'Unknown';
  }
}
