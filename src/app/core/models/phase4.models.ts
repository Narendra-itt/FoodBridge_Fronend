export enum WaitlistStatus {
  Waiting = 1,
  Offered = 2,
  Accepted = 3,
  Expired = 4,
  Cancelled = 5
}

export interface MatchedRecipient {
  recipientId: string;
  organizationName: string;
  capacity: number;
  serviceRadiusKm: number;
  collectionCapability: string;
  distanceKm: number;
  matchScore: number;
  quantityCompatible: boolean;
  availabilityCompatible: boolean;
  explanations: string[];
  warnings: string[];
}

export interface MatchedDonation {
  donationId: string;
  donorBusinessName: string;
  foodName: string;
  category: string;
  dietType: string;
  remainingQuantity: number;
  unit: string;
  pickupDeadline: string;
  safeUntil: string;
  address: string;
  distanceKm: number;
  matchScore: number;
  quantityCompatible: boolean;
  availabilityCompatible: boolean;
  explanations: string[];
  warnings: string[];
}

export interface MatchingRecommendation {
  targetType: string;
  targetId: string;
  title: string;
  matchScore: number;
  distanceKm: number;
  quantityCompatible: boolean;
  availabilityCompatible: boolean;
  explanations: string[];
  warnings: string[];
}

export interface WaitlistEntry {
  waitlistEntryId: string;
  donationId: string;
  recipientId: string;
  recipientOrganizationName: string;
  requestedQuantity: number;
  queuePosition: number;
  status: WaitlistStatus;
  offerExpiresAt?: string | null;
  createdAt: string;
}

export interface CategoryBreakdown {
  category: string;
  count: number;
  totalQuantity: number;
}

export interface MonthlyTrend {
  year: number;
  month: number;
  completedCount: number;
  rescuedQuantity: number;
}

export interface TopParticipant {
  id: string;
  name: string;
  completedCount: number;
  totalQuantity: number;
}

export interface EstimatedImpact {
  estimatedMealsSupported: number;
  estimatedCo2PreventedKg: number;
  methodologyNote: string;
  isEstimated: boolean;
}

export interface DonorAnalytics {
  totalDonations: number;
  completedDonations: number;
  expiredDonations: number;
  totalQuantityDonated: number;
  totalQuantityRescued: number;
  completionRatePercent: number;
  averagePickupMinutes: number;
  categories: CategoryBreakdown[];
  monthlyTrends: MonthlyTrend[];
  estimatedImpact: EstimatedImpact;
}

export interface RecipientAnalytics {
  totalRequests: number;
  acceptedOrCompletedRequests: number;
  successfulCollections: number;
  totalQuantityReceived: number;
  acceptanceRatePercent: number;
  averageCollectionMinutes: number;
  categories: CategoryBreakdown[];
  monthlyTrends: MonthlyTrend[];
  estimatedImpact: EstimatedImpact;
}

export interface AdminAnalytics {
  totalRegisteredDonors: number;
  totalRegisteredRecipients: number;
  totalActiveDonations: number;
  totalCompletedDonations: number;
  totalExpiredDonations: number;
  totalActualFoodRescued: number;
  categories: CategoryBreakdown[];
  monthlyTrends: MonthlyTrend[];
  topDonors: TopParticipant[];
  topRecipients: TopParticipant[];
  estimatedImpact: EstimatedImpact;
}

export interface DonationImage {
  imageId: string;
  donationId: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  uploadedAt: string;
}
