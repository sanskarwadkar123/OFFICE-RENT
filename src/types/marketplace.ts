export type UserRole = 'corporate' | 'landlord' | 'admin';
export type AccountStatus = 'active' | 'suspended';
export type BuildingClass = 'Class A+' | 'Class A' | 'Class B+' | 'Campus';
export type AvailabilityStatus = 'available' | 'reserved' | 'leased' | 'maintenance';
export type ApprovalStatus = 'pending_review' | 'approved' | 'rejected' | 'changes_requested';
export type InquiryStatus =
  | 'submitted'
  | 'under_review'
  | 'tour_scheduled'
  | 'approved'
  | 'declined'
  | 'withdrawn';
export type DocumentStatus = 'pending' | 'verified' | 'rejected';

export type ActivePanel = 'marketplace' | 'corporate' | 'landlord' | 'admin';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'sanskarwadkar123@gmail.com';

export const ID_REGEX = /^[a-zA-Z0-9_-]+$/;

/**
 * Validation constants synchronized verbatim with firebase-blueprint.json and firestore.rules.
 */
export const BLUEPRINT_LIMITS = {
  idMax: 128,
  displayNameMin: 2,
  displayNameMax: 120,
  companyNameMin: 2,
  companyNameMax: 160,
  emailMax: 200,
  phoneMax: 40,
  businessAddressMax: 240,
  registrationNumberMax: 80,
  officeTitleMin: 3,
  officeTitleMax: 140,
  cityMax: 80,
  districtMax: 80,
  addressMin: 5,
  addressMax: 200,
  descriptionMin: 10,
  descriptionMax: 2000,
  amenitiesMax: 20,
  amenityItemMax: 80,
  imageUrlsMax: 8,
  imageUrlItemMax: 500,
  approvalNotesMax: 500,
  inquiryMessageMin: 5,
  inquiryMessageMax: 1500,
  inquiryNoteMax: 600,
  docTitleMin: 2,
  docTitleMax: 140,
  docCategoryMax: 80,
  fileNameMax: 200,
  mimeTypeMax: 120,
  checksumMax: 128,
  referenceNumberMax: 80,
  reviewNotesMax: 500,
  activitySummaryMax: 300,
} as const;

export interface UserProfile {
  uid: string;
  displayName: string;
  companyName: string;
  role: UserRole;
  accountStatus: AccountStatus;
  isVerified: boolean;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface UserPrivateInfo {
  uid: string;
  email: string;
  phone?: string;
  businessAddress?: string;
  registrationNumber?: string;
  updatedAt: Date | null;
}

export interface OfficeListing {
  id: string;
  landlordId: string;
  landlordCompany: string;
  title: string;
  city: string;
  district: string;
  address: string;
  buildingClass: BuildingClass;
  areaSqFt: number;
  capacity: number;
  monthlyRent: number;
  minLeaseMonths: number;
  description: string;
  amenities: string[];
  imageUrls: string[];
  availabilityStatus: AvailabilityStatus;
  approvalStatus: ApprovalStatus;
  approvalNotes?: string;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface RentalInquiry {
  id: string;
  officeId: string;
  officeTitle: string;
  officeCity: string;
  landlordId: string;
  corporateUserId: string;
  companyName: string;
  contactName: string;
  contactEmail: string;
  teamSize: number;
  moveInDate: string;
  leaseMonths: number;
  monthlyRentSnapshot: number;
  message: string;
  status: InquiryStatus;
  landlordNote?: string;
  adminNote?: string;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface ComplianceDocument {
  id: string;
  ownerId: string;
  ownerRole: UserRole;
  organizationName: string;
  propertyId?: string;
  propertyTitle?: string;
  title: string;
  category: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  checksum: string;
  referenceNumber?: string;
  status: DocumentStatus;
  reviewNotes?: string;
  reviewedBy?: string;
  uploadedAt: Date | null;
  updatedAt: Date | null;
}

export interface ActivityLog {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  actionType: string;
  targetType: 'office' | 'inquiry' | 'document' | 'user';
  targetId: string;
  summary: string;
  createdAt: Date | null;
}

export const HERO_BANNER_IMAGE = '/src/assets/images/hero_executive_office_1796185013413.jpg';

export const ARCHITECTURAL_IMAGE_PRESETS = [
  {
    label: 'Financial Tower Corner Suite',
    url: '/src/assets/images/office_financial_tower_1796185013844.jpg',
  },
  {
    label: 'Heritage Brick & Timber Loft',
    url: '/src/assets/images/office_creative_loft_1796185013810.jpg',
  },
  {
    label: 'Enterprise Campus Atrium',
    url: '/src/assets/images/office_campus_pavilion_1796185014670.jpg',
  },
  {
    label: 'Executive Boardroom & Reception',
    url: '/src/assets/images/office_boardroom_hub_1796185014743.jpg',
  },
  {
    label: 'Turnkey Daylight Focus Suite',
    url: '/src/assets/images/office_boutique_suite_1796185015733.jpg',
  },
] as const;

export const STANDARD_AMENITIES = [
  '10 Gbps Dual Fiber',
  'Dedicated Executive Boardrooms',
  '24/7 Biometric Access',
  'LEED Platinum Certified',
  'Private Reception & Concierge',
  'Acoustic Phone & Focus Pods',
  'On-Site Parking & EV Charging',
  'Full Kitchen & Espresso Bar',
  'Backup Generator Power',
  'Bike Storage & Shower Suites',
] as const;

export const CORPORATE_DOC_CATEGORIES = [
  'Certificate of Incorporation',
  'Tax Clearance / W-9',
  'Financial Good Standing',
  'Authorized Signatory ID',
  'Commercial Liability Insurance',
] as const;

export const LANDLORD_DOC_CATEGORIES = [
  'Property Deed / Title',
  'Fire & Life Safety Certificate',
  'Commercial Zoning Permit',
  'Architectural Floor Plan',
  'Building Energy Rating',
] as const;
