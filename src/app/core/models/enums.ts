export enum UserRole {
  Donor = 1,
  RecipientOrganization = 2,
  Admin = 3,
  Volunteer = 4
}

export enum AccountStatus {
  PendingVerification = 1,
  Active = 2,
  Rejected = 3,
  Suspended = 4
}

export enum VerificationStatus {
  Pending = 1,
  Approved = 2,
  Rejected = 3
}

export enum DonationStatus {
  Draft = 1,
  Available = 2,
  PartiallyReserved = 3,
  FullyReserved = 4,
  AwaitingPickup = 5,
  Completed = 6,
  Paused = 7,
  Cancelled = 8,
  Expired = 9,
  Rejected = 10,
  Closed = 11
}

export enum DonationRequestStatus {
  Pending = 1,
  Accepted = 2,
  PartiallyAccepted = 3,
  AwaitingPickup = 4,
  Completed = 5,
  Declined = 6,
  Cancelled = 7,
  Expired = 8,
  NoShow = 9,
  Disputed = 10
}

export enum PickupStatus {
  Scheduled = 1,
  PickedUp = 2,
  HandedOver = 3,
  NoShow = 4,
  Disputed = 5,
  Cancelled = 6
}

export enum NotificationChannel {
  InApp = 1,
  Email = 2,
  Sms = 3
}

export enum NotificationType {
  AccountVerification = 1,
  AccountStatusChanged = 2,
  DonationPublished = 3,
  DonationUpdated = 4,
  DonationExpiring = 5,
  DonationCancelled = 6,
  RequestSubmitted = 7,
  RequestAccepted = 8,
  RequestPartiallyAccepted = 9,
  RequestDeclined = 10,
  RequestCancelled = 11,
  PickupReminder = 12,
  HandoverConfirmed = 13,
  DiscrepancyReported = 14,
  NoShowRecorded = 15,
  WaitlistOffer = 16
}

export enum NotificationDeliveryStatus {
  Pending = 1,
  Sent = 2,
  Failed = 3
}
