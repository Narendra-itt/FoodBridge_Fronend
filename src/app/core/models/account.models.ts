import { AccountStatus, UserRole, VerificationStatus } from './enums';

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  organizationOrBusinessName: string;
  capacity?: number | null;
  serviceRadiusKm?: number | null;
  collectionCapability?: string | null;
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

export interface RegisterResponse {
  userId: string;
  email: string;
  role: UserRole;
  accountStatus: AccountStatus;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface LogoutRequest {
  refreshToken?: string | null;
}

export interface AuthResponse {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  accountStatus: AccountStatus;
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
}

export interface UserProfile {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  accountStatus: AccountStatus;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateUserProfileRequest {
  name: string;
}

export interface LocationDto {
  locationId: string;
  address: string;
  latitude: number;
  longitude: number;
}

export interface CreateDonorProfileRequest {
  businessName: string;
  address: string;
  latitude: number;
  longitude: number;
}

export interface UpdateDonorProfileRequest {
  businessName: string;
  primaryLocationId?: string | null;
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

export interface DonorProfile {
  donorId: string;
  userId: string;
  businessName: string;
  verificationStatus: VerificationStatus;
  rejectionReason?: string | null;
  pickupLocations: LocationDto[];
}

export interface CreateRecipientProfileRequest {
  organizationName: string;
  capacity: number;
  serviceRadiusKm: number;
  collectionCapability: string;
  address: string;
  latitude: number;
  longitude: number;
}

export interface UpdateRecipientProfileRequest {
  organizationName: string;
  capacity: number;
  serviceRadiusKm: number;
  collectionCapability: string;
  primaryLocationId?: string | null;
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

export interface RecipientProfile {
  recipientId: string;
  userId: string;
  organizationName: string;
  capacity: number;
  serviceRadiusKm: number;
  collectionCapability: string;
  verificationStatus: VerificationStatus;
  rejectionReason?: string | null;
  serviceLocations: LocationDto[];
}

export interface PendingVerification {
  profileId: string;
  userId: string;
  role: UserRole;
  organizationOrBusinessName: string;
  verificationStatus: VerificationStatus;
}

export interface RejectVerificationRequest {
  reason: string;
}

export interface AccountStatusChange {
  userId: string;
  accountStatus: AccountStatus;
}
