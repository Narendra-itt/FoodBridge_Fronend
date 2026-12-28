import {
  DonationRequestStatus,
  DonationStatus,
  NotificationChannel,
  NotificationDeliveryStatus,
  NotificationType,
  PickupStatus
} from './enums';

export interface CreateDonationRequest {
  locationId: string;
  foodName: string;
  category: string;
  dietType: string;
  description?: string | null;
  quantity: number;
  unit: string;
  preparedAt: string;
  pickupStart: string;
  pickupDeadline: string;
  storageNotes?: string | null;
}

export type UpdateDonationRequest = CreateDonationRequest;

export interface Donation {
  donationId: string;
  donorId: string;
  locationId: string;
  foodName: string;
  category: string;
  dietType: string;
  description?: string | null;
  quantity: number;
  reservedQuantity: number;
  remainingQuantity: number;
  unit: string;
  preparedAt: string;
  safeUntil: string;
  pickupStart: string;
  pickupDeadline: string;
  storageNotes?: string | null;
  status: DonationStatus;
}

export interface NearbyDonation {
  donationId: string;
  donorBusinessName: string;
  foodName: string;
  category: string;
  dietType: string;
  description?: string | null;
  remainingQuantity: number;
  unit: string;
  pickupStart: string;
  pickupDeadline: string;
  safeUntil: string;
  address: string;
  latitude: number;
  longitude: number;
  distanceKm: number;
}

export interface NearbyRecipient {
  recipientId: string;
  organizationName: string;
  capacity: number;
  serviceRadiusKm: number;
  collectionCapability: string;
  address: string;
  latitude: number;
  longitude: number;
  distanceKm: number;
  activeRequestCount?: number;
}

export interface NearbyDonor {
  donorId: string;
  businessName: string;
  address: string;
  latitude: number;
  longitude: number;
  distanceKm: number;
  activeDonationCount: number;
  activeDonations: NearbyDonation[];
}

export interface SubmitDonationRequestPayload {
  requestedQuantity: number;
  expectedArrivalAt?: string | null;
}

export interface AcceptDonationRequestPayload {
  approvedQuantity?: number | null;
}

export interface AdjustDonationRequestPayload {
  adjustedQuantity: number;
}

export interface DeclineDonationRequestPayload {
  reason?: string | null;
}

export interface PartyContact {
  name: string;
  email: string;
  address?: string | null;
}

export interface DonationRequestItem {
  requestId: string;
  donationId: string;
  recipientId: string;
  recipientOrganizationName: string;
  requestedQuantity: number;
  approvedQuantity?: number | null;
  actualQuantity?: number | null;
  status: DonationRequestStatus;
  expectedArrivalAt?: string | null;
  createdAt: string;
  decisionReason?: string | null;
  requiresRecipientConfirmation?: boolean;
  donorContact?: PartyContact | null;
  recipientContact?: PartyContact | null;
}

export interface ConfirmHandoverPayload {
  actualQuantity: number;
  evidenceReference?: string | null;
}

export interface ReportNoShowPayload {
  notes?: string | null;
}

export interface ReportDiscrepancyPayload {
  reportedQuantity: number;
  reason: string;
}

export interface PickupOutcome {
  requestId: string;
  requestStatus: DonationRequestStatus;
  pickupStatus: PickupStatus;
  actualQuantity?: number | null;
  donorReportedQuantity?: number | null;
  recipientReportedQuantity?: number | null;
  handoverAt?: string | null;
  noShowAt?: string | null;
  discrepancyNotes?: string | null;
  donorContact?: PartyContact | null;
  recipientContact?: PartyContact | null;
}

export interface NotificationItem {
  notificationId: string;
  channel: NotificationChannel;
  type: NotificationType;
  message: string;
  isRead: boolean;
  deliveryStatus: NotificationDeliveryStatus;
  createdAt: string;
}

export interface DonationHistoryItem {
  id: string;
  foodName: string;
  category: string;
  quantity: number;
  unit: string;
  status: string;
  timestamp: string;
}

export interface ImpactReport {
  completedDonationsCount: number;
  completedRequestsCount: number;
  totalRescuedQuantity: number;
  from?: string | null;
  to?: string | null;
}
