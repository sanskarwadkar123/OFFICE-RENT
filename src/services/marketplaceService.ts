import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase/config';
import {
  type AccountStatus,
  type ActivityLog,
  ARCHITECTURAL_IMAGE_PRESETS,
  type ApprovalStatus,
  type AvailabilityStatus,
  BLUEPRINT_LIMITS,
  type BuildingClass,
  type ComplianceDocument,
  type DocumentStatus,
  HERO_BANNER_IMAGE,
  ID_REGEX,
  type InquiryStatus,
  type OfficeListing,
  type RentalInquiry,
  type UserPrivateInfo,
  type UserProfile,
  type UserRole,
} from '../types/marketplace';

function sanitizeString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function generateSafeId(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 12) || 'id';
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  const candidate = `${cleanPrefix}_${rand}`;
  return ID_REGEX.test(candidate) ? candidate.slice(0, BLUEPRINT_LIMITS.idMax) : `${cleanPrefix}_${Date.now()}`;
}

function toDate(value: unknown): Date | null {
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  return null;
}

function mapUserProfile(data: Record<string, unknown>, id: string): UserProfile {
  return {
    uid: String(data.uid || id),
    displayName: String(data.displayName || ''),
    companyName: String(data.companyName || ''),
    role: (data.role as UserRole) || 'corporate',
    accountStatus: (data.accountStatus as AccountStatus) || 'active',
    isVerified: Boolean(data.isVerified),
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

function mapUserPrivateInfo(data: Record<string, unknown>, uid: string): UserPrivateInfo {
  return {
    uid: String(data.uid || uid),
    email: String(data.email || ''),
    phone: typeof data.phone === 'string' ? data.phone : undefined,
    businessAddress: typeof data.businessAddress === 'string' ? data.businessAddress : undefined,
    registrationNumber: typeof data.registrationNumber === 'string' ? data.registrationNumber : undefined,
    updatedAt: toDate(data.updatedAt),
  };
}

function mapOfficeListing(data: Record<string, unknown>, id: string): OfficeListing {
  return {
    id: String(data.id || id),
    landlordId: String(data.landlordId || ''),
    landlordCompany: String(data.landlordCompany || ''),
    title: String(data.title || ''),
    city: String(data.city || ''),
    district: String(data.district || ''),
    address: String(data.address || ''),
    buildingClass: (data.buildingClass as BuildingClass) || 'Class A',
    areaSqFt: Number(data.areaSqFt || 0),
    capacity: Number(data.capacity || 0),
    monthlyRent: Number(data.monthlyRent || 0),
    minLeaseMonths: Number(data.minLeaseMonths || 12),
    description: String(data.description || ''),
    amenities: Array.isArray(data.amenities) ? data.amenities.map(String) : [],
    imageUrls: Array.isArray(data.imageUrls) ? data.imageUrls.map(String) : [],
    availabilityStatus: (data.availabilityStatus as AvailabilityStatus) || 'available',
    approvalStatus: (data.approvalStatus as ApprovalStatus) || 'pending_review',
    approvalNotes: typeof data.approvalNotes === 'string' ? data.approvalNotes : undefined,
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

function mapRentalInquiry(data: Record<string, unknown>, id: string): RentalInquiry {
  return {
    id: String(data.id || id),
    officeId: String(data.officeId || ''),
    officeTitle: String(data.officeTitle || ''),
    officeCity: String(data.officeCity || ''),
    landlordId: String(data.landlordId || ''),
    corporateUserId: String(data.corporateUserId || ''),
    companyName: String(data.companyName || ''),
    contactName: String(data.contactName || ''),
    contactEmail: String(data.contactEmail || ''),
    teamSize: Number(data.teamSize || 1),
    moveInDate: String(data.moveInDate || ''),
    leaseMonths: Number(data.leaseMonths || 12),
    monthlyRentSnapshot: Number(data.monthlyRentSnapshot || 0),
    message: String(data.message || ''),
    status: (data.status as InquiryStatus) || 'submitted',
    landlordNote: typeof data.landlordNote === 'string' ? data.landlordNote : undefined,
    adminNote: typeof data.adminNote === 'string' ? data.adminNote : undefined,
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

function mapComplianceDocument(data: Record<string, unknown>, id: string): ComplianceDocument {
  return {
    id: String(data.id || id),
    ownerId: String(data.ownerId || ''),
    ownerRole: (data.ownerRole as UserRole) || 'corporate',
    organizationName: String(data.organizationName || ''),
    propertyId: typeof data.propertyId === 'string' ? data.propertyId : undefined,
    propertyTitle: typeof data.propertyTitle === 'string' ? data.propertyTitle : undefined,
    title: String(data.title || ''),
    category: String(data.category || ''),
    fileName: String(data.fileName || ''),
    mimeType: String(data.mimeType || 'application/octet-stream'),
    fileSizeBytes: Number(data.fileSizeBytes || 1),
    checksum: String(data.checksum || ''),
    referenceNumber: typeof data.referenceNumber === 'string' ? data.referenceNumber : undefined,
    status: (data.status as DocumentStatus) || 'pending',
    reviewNotes: typeof data.reviewNotes === 'string' ? data.reviewNotes : undefined,
    reviewedBy: typeof data.reviewedBy === 'string' ? data.reviewedBy : undefined,
    uploadedAt: toDate(data.uploadedAt),
    updatedAt: toDate(data.updatedAt),
  };
}

function mapActivityLog(data: Record<string, unknown>, id: string): ActivityLog {
  return {
    id: String(data.id || id),
    actorId: String(data.actorId || ''),
    actorName: String(data.actorName || ''),
    actorRole: (data.actorRole as UserRole) || 'corporate',
    actionType: String(data.actionType || ''),
    targetType: (data.targetType as ActivityLog['targetType']) || 'office',
    targetId: String(data.targetId || ''),
    summary: String(data.summary || ''),
    createdAt: toDate(data.createdAt),
  };
}

function sortByDateDesc<T>(items: T[], getDate: (item: T) => Date | null): T[] {
  return [...items].sort((a, b) => {
    const da = getDate(a)?.getTime() ?? 0;
    const dbTime = getDate(b)?.getTime() ?? 0;
    return dbTime - da;
  });
}

// -----------------------------------------------------------------------------
// Activity Logging
// -----------------------------------------------------------------------------
export async function logActivity(params: {
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  actionType: string;
  targetType: ActivityLog['targetType'];
  targetId: string;
  summary: string;
}): Promise<void> {
  const id = generateSafeId('log');
  const path = `activityLogs/${id}`;
  try {
    await setDoc(doc(db, 'activityLogs', id), {
      id,
      actorId: sanitizeString(params.actorId, BLUEPRINT_LIMITS.idMax),
      actorName: sanitizeString(params.actorName || 'User', BLUEPRINT_LIMITS.displayNameMax),
      actorRole: params.actorRole,
      actionType: sanitizeString(params.actionType, 60),
      targetType: params.targetType,
      targetId: sanitizeString(params.targetId, BLUEPRINT_LIMITS.idMax),
      summary: sanitizeString(params.summary, BLUEPRINT_LIMITS.activitySummaryMax),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeActivityLogs(
  onData: (logs: ActivityLog[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'activityLogs';
  return onSnapshot(
    collection(db, path),
    (snap) => {
      const rows = snap.docs.map((d) => mapActivityLog(d.data(), d.id));
      onData(sortByDateDesc(rows, (r) => r.createdAt));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        if (onError && e instanceof Error) onError(e);
      }
    }
  );
}

// -----------------------------------------------------------------------------
// User Profiles & PII Isolation
// -----------------------------------------------------------------------------
export async function fetchUserProfile(uid: string): Promise<{
  profile: UserProfile | null;
  privateInfo: UserPrivateInfo | null;
  isAdminRecord: boolean;
}> {
  try {
    const [profileSnap, privateSnap, adminSnap] = await Promise.all([
      getDoc(doc(db, 'users', uid)),
      getDoc(doc(db, 'users', uid, 'private', 'info')),
      getDoc(doc(db, 'admins', uid)).catch(() => null),
    ]);

    return {
      profile: profileSnap.exists() ? mapUserProfile(profileSnap.data(), profileSnap.id) : null,
      privateInfo: privateSnap.exists() ? mapUserPrivateInfo(privateSnap.data(), uid) : null,
      isAdminRecord: Boolean(adminSnap && adminSnap.exists()),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }
}

export async function createOrCompleteUserRegistration(params: {
  uid: string;
  displayName: string;
  companyName: string;
  role: 'corporate' | 'landlord' | 'admin';
  email: string;
  phone?: string;
  businessAddress?: string;
  registrationNumber?: string;
  isAdminBootstrap?: boolean;
}): Promise<void> {
  const cleanDisplay = sanitizeString(params.displayName, BLUEPRINT_LIMITS.displayNameMax);
  const cleanCompany = sanitizeString(params.companyName, BLUEPRINT_LIMITS.companyNameMax);
  const cleanEmail = sanitizeString(params.email, BLUEPRINT_LIMITS.emailMax);

  try {
    await setDoc(doc(db, 'users', params.uid), {
      uid: params.uid,
      displayName: cleanDisplay.length >= 2 ? cleanDisplay : 'Platform User',
      companyName: cleanCompany.length >= 2 ? cleanCompany : 'Enterprise Org',
      role: params.role,
      accountStatus: 'active',
      isVerified: Boolean(params.isAdminBootstrap),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const privatePayload: Record<string, unknown> = {
      uid: params.uid,
      email: cleanEmail,
      updatedAt: serverTimestamp(),
    };
    if (params.phone?.trim()) {
      privatePayload.phone = sanitizeString(params.phone, BLUEPRINT_LIMITS.phoneMax);
    }
    if (params.businessAddress?.trim()) {
      privatePayload.businessAddress = sanitizeString(params.businessAddress, BLUEPRINT_LIMITS.businessAddressMax);
    }
    if (params.registrationNumber?.trim()) {
      privatePayload.registrationNumber = sanitizeString(
        params.registrationNumber,
        BLUEPRINT_LIMITS.registrationNumberMax
      );
    }

    await setDoc(doc(db, 'users', params.uid, 'private', 'info'), privatePayload);

    if (params.isAdminBootstrap) {
      await setDoc(doc(db, 'admins', params.uid), {
        uid: params.uid,
        email: cleanEmail,
        grantedAt: serverTimestamp(),
      });
    }

    await logActivity({
      actorId: params.uid,
      actorName: cleanDisplay,
      actorRole: params.role,
      actionType: 'USER_REGISTERED',
      targetType: 'user',
      targetId: params.uid,
      summary: `${cleanCompany} registered as ${params.role} account.`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${params.uid}`);
  }
}

export async function updateOwnContactInfo(params: {
  uid: string;
  displayName: string;
  companyName: string;
  email: string;
  phone?: string;
  businessAddress?: string;
  registrationNumber?: string;
}): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', params.uid), {
      displayName: sanitizeString(params.displayName, BLUEPRINT_LIMITS.displayNameMax),
      companyName: sanitizeString(params.companyName, BLUEPRINT_LIMITS.companyNameMax),
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(db, 'users', params.uid, 'private', 'info'), {
      uid: params.uid,
      email: sanitizeString(params.email, BLUEPRINT_LIMITS.emailMax),
      phone: sanitizeString(params.phone || '', BLUEPRINT_LIMITS.phoneMax),
      businessAddress: sanitizeString(params.businessAddress || '', BLUEPRINT_LIMITS.businessAddressMax),
      registrationNumber: sanitizeString(
        params.registrationNumber || '',
        BLUEPRINT_LIMITS.registrationNumberMax
      ),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${params.uid}`);
  }
}

export function subscribeAllUsers(
  onData: (users: UserProfile[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'users'),
    (snap) => {
      const users = snap.docs.map((d) => mapUserProfile(d.data(), d.id));
      onData(sortByDateDesc(users, (u) => u.createdAt));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'users');
      } catch (e) {
        if (onError && e instanceof Error) onError(e);
      }
    }
  );
}

export async function adminUpdateUser(params: {
  adminId: string;
  adminName: string;
  targetUser: UserProfile;
  updates: Partial<Pick<UserProfile, 'role' | 'accountStatus' | 'isVerified'>>;
}): Promise<void> {
  const path = `users/${params.targetUser.uid}`;
  try {
    await updateDoc(doc(db, 'users', params.targetUser.uid), {
      ...updatesToPersist(params.updates),
      updatedAt: serverTimestamp(),
    });

    if (params.updates.role === 'admin') {
      const priv = await getDoc(doc(db, 'users', params.targetUser.uid, 'private', 'info'));
      const email = priv.exists() ? String(priv.data().email || 'admin@meridian.local') : 'admin@meridian.local';
      await setDoc(doc(db, 'admins', params.targetUser.uid), {
        uid: params.targetUser.uid,
        email,
        grantedAt: serverTimestamp(),
      });
    }

    await logActivity({
      actorId: params.adminId,
      actorName: params.adminName,
      actorRole: 'admin',
      actionType: 'USER_UPDATED',
      targetType: 'user',
      targetId: params.targetUser.uid,
      summary: `Updated ${params.targetUser.companyName} (${Object.entries(params.updates)
        .map(([k, v]) => `${k}: ${String(v)}`)
        .join(', ')}).`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

function updatesToPersist(updates: Partial<Pick<UserProfile, 'role' | 'accountStatus' | 'isVerified'>>) {
  const out: Record<string, unknown> = {};
  if (updates.role !== undefined) out.role = updates.role;
  if (updates.accountStatus !== undefined) out.accountStatus = updates.accountStatus;
  if (updates.isVerified !== undefined) out.isVerified = updates.isVerified;
  return out;
}

// -----------------------------------------------------------------------------
// Office Listings
// -----------------------------------------------------------------------------
export async function fetchApprovedOfficesOnce(): Promise<OfficeListing[]> {
  const path = 'offices';
  try {
    const q = query(collection(db, path), where('approvalStatus', '==', 'approved'));
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) => mapOfficeListing(d.data(), d.id));
    return sortByDateDesc(rows, (o) => o.createdAt);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeApprovedOffices(
  onData: (offices: OfficeListing[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'offices'), where('approvalStatus', '==', 'approved'));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => mapOfficeListing(d.data(), d.id));
      onData(sortByDateDesc(rows, (o) => o.createdAt));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'offices');
      } catch (e) {
        if (onError && e instanceof Error) onError(e);
      }
    }
  );
}

export function subscribeLandlordOffices(
  landlordId: string,
  onData: (offices: OfficeListing[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'offices'), where('landlordId', '==', landlordId));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => mapOfficeListing(d.data(), d.id));
      onData(sortByDateDesc(rows, (o) => o.createdAt));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'offices');
      } catch (e) {
        if (onError && e instanceof Error) onError(e);
      }
    }
  );
}

export function subscribeAllOfficesAdmin(
  onData: (offices: OfficeListing[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'offices'),
    (snap) => {
      const rows = snap.docs.map((d) => mapOfficeListing(d.data(), d.id));
      onData(sortByDateDesc(rows, (o) => o.createdAt));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'offices');
      } catch (e) {
        if (onError && e instanceof Error) onError(e);
      }
    }
  );
}

export interface OfficeFormInput {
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
}

function sanitizeOfficeFields(input: OfficeFormInput) {
  const amenities = input.amenities
    .map((a) => sanitizeString(a, BLUEPRINT_LIMITS.amenityItemMax))
    .filter(Boolean)
    .slice(0, BLUEPRINT_LIMITS.amenitiesMax);
  const imageUrls = input.imageUrls
    .map((u) => sanitizeString(u, BLUEPRINT_LIMITS.imageUrlItemMax))
    .filter(Boolean)
    .slice(0, BLUEPRINT_LIMITS.imageUrlsMax);

  return {
    landlordCompany: sanitizeString(input.landlordCompany, BLUEPRINT_LIMITS.companyNameMax),
    title: sanitizeString(input.title, BLUEPRINT_LIMITS.officeTitleMax),
    city: sanitizeString(input.city, BLUEPRINT_LIMITS.cityMax),
    district: sanitizeString(input.district, BLUEPRINT_LIMITS.districtMax),
    address: sanitizeString(input.address, BLUEPRINT_LIMITS.addressMax),
    buildingClass: input.buildingClass,
    areaSqFt: Math.max(100, Math.min(1000000, Math.round(Number(input.areaSqFt) || 1000))),
    capacity: Math.max(1, Math.min(50000, Math.round(Number(input.capacity) || 10))),
    monthlyRent: Math.max(100, Math.min(10000000, Math.round(Number(input.monthlyRent) || 5000))),
    minLeaseMonths: Math.max(1, Math.min(240, Math.round(Number(input.minLeaseMonths) || 12))),
    description: sanitizeString(input.description, BLUEPRINT_LIMITS.descriptionMax),
    amenities: amenities.length > 0 ? amenities : ['10 Gbps Dual Fiber'],
    imageUrls: imageUrls.length > 0 ? imageUrls : [ARCHITECTURAL_IMAGE_PRESETS[0].url],
    availabilityStatus: input.availabilityStatus,
  };
}

export async function createOfficeListing(params: {
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  input: OfficeFormInput;
  autoApproveAsAdmin?: boolean;
}): Promise<string> {
  const id = generateSafeId('off');
  const clean = sanitizeOfficeFields(params.input);
  const approvalStatus: ApprovalStatus = params.autoApproveAsAdmin ? 'approved' : 'pending_review';

  try {
    await setDoc(doc(db, 'offices', id), {
      id,
      landlordId: params.actorId,
      ...clean,
      approvalStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await logActivity({
      actorId: params.actorId,
      actorName: params.actorName,
      actorRole: params.actorRole,
      actionType: 'OFFICE_CREATED',
      targetType: 'office',
      targetId: id,
      summary: `Submitted office listing "${clean.title}" in ${clean.city} (${approvalStatus}).`,
    });

    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `offices/${id}`);
  }
}

export async function updateOfficeListing(params: {
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  officeId: string;
  input: OfficeFormInput;
  isAdminAction?: boolean;
}): Promise<void> {
  const clean = sanitizeOfficeFields(params.input);
  const payload: Record<string, unknown> = {
    ...clean,
    updatedAt: serverTimestamp(),
  };

  if (!params.isAdminAction) {
    payload.approvalStatus = 'pending_review';
  }

  try {
    await updateDoc(doc(db, 'offices', params.officeId), payload);

    await logActivity({
      actorId: params.actorId,
      actorName: params.actorName,
      actorRole: params.actorRole,
      actionType: 'OFFICE_UPDATED',
      targetType: 'office',
      targetId: params.officeId,
      summary: `Updated details for "${clean.title}".`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `offices/${params.officeId}`);
  }
}

export async function updateOfficeAvailability(params: {
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  office: OfficeListing;
  availabilityStatus: AvailabilityStatus;
}): Promise<void> {
  try {
    await updateDoc(doc(db, 'offices', params.office.id), {
      availabilityStatus: params.availabilityStatus,
      updatedAt: serverTimestamp(),
    });

    await logActivity({
      actorId: params.actorId,
      actorName: params.actorName,
      actorRole: params.actorRole,
      actionType: 'OFFICE_AVAILABILITY_CHANGED',
      targetType: 'office',
      targetId: params.office.id,
      summary: `Marked "${params.office.title}" as ${params.availabilityStatus}.`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `offices/${params.office.id}`);
  }
}

export async function adminModerateOffice(params: {
  adminId: string;
  adminName: string;
  office: OfficeListing;
  approvalStatus: ApprovalStatus;
  approvalNotes?: string;
}): Promise<void> {
  try {
    await updateDoc(doc(db, 'offices', params.office.id), {
      approvalStatus: params.approvalStatus,
      approvalNotes: sanitizeString(params.approvalNotes || '', BLUEPRINT_LIMITS.approvalNotesMax),
      updatedAt: serverTimestamp(),
    });

    await logActivity({
      actorId: params.adminId,
      actorName: params.adminName,
      actorRole: 'admin',
      actionType: 'OFFICE_MODERATED',
      targetType: 'office',
      targetId: params.office.id,
      summary: `Set "${params.office.title}" approval to ${params.approvalStatus}.`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `offices/${params.office.id}`);
  }
}

export async function deleteOfficeListing(params: {
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  office: OfficeListing;
}): Promise<void> {
  try {
    await deleteDoc(doc(db, 'offices', params.office.id));

    await logActivity({
      actorId: params.actorId,
      actorName: params.actorName,
      actorRole: params.actorRole,
      actionType: 'OFFICE_DELETED',
      targetType: 'office',
      targetId: params.office.id,
      summary: `Removed listing "${params.office.title}".`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `offices/${params.office.id}`);
  }
}

// -----------------------------------------------------------------------------
// Rental Inquiries
// -----------------------------------------------------------------------------
export function subscribeCorporateInquiries(
  corporateUserId: string,
  onData: (inquiries: RentalInquiry[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'inquiries'), where('corporateUserId', '==', corporateUserId));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => mapRentalInquiry(d.data(), d.id));
      onData(sortByDateDesc(rows, (r) => r.createdAt));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'inquiries');
      } catch (e) {
        if (onError && e instanceof Error) onError(e);
      }
    }
  );
}

export function subscribeLandlordInquiries(
  landlordId: string,
  onData: (inquiries: RentalInquiry[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'inquiries'), where('landlordId', '==', landlordId));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => mapRentalInquiry(d.data(), d.id));
      onData(sortByDateDesc(rows, (r) => r.createdAt));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'inquiries');
      } catch (e) {
        if (onError && e instanceof Error) onError(e);
      }
    }
  );
}

export function subscribeAllInquiriesAdmin(
  onData: (inquiries: RentalInquiry[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'inquiries'),
    (snap) => {
      const rows = snap.docs.map((d) => mapRentalInquiry(d.data(), d.id));
      onData(sortByDateDesc(rows, (r) => r.createdAt));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'inquiries');
      } catch (e) {
        if (onError && e instanceof Error) onError(e);
      }
    }
  );
}

export async function createRentalInquiry(params: {
  office: OfficeListing;
  corporateUserId: string;
  actorRole: UserRole;
  companyName: string;
  contactName: string;
  contactEmail: string;
  teamSize: number;
  moveInDate: string;
  leaseMonths: number;
  message: string;
}): Promise<string> {
  const id = generateSafeId('inq');
  const cleanCompany = sanitizeString(params.companyName, BLUEPRINT_LIMITS.companyNameMax);
  const cleanContact = sanitizeString(params.contactName, BLUEPRINT_LIMITS.displayNameMax);

  try {
    await setDoc(doc(db, 'inquiries', id), {
      id,
      officeId: params.office.id,
      officeTitle: sanitizeString(params.office.title, BLUEPRINT_LIMITS.officeTitleMax),
      officeCity: sanitizeString(params.office.city, BLUEPRINT_LIMITS.cityMax),
      landlordId: params.office.landlordId,
      corporateUserId: params.corporateUserId,
      companyName: cleanCompany,
      contactName: cleanContact,
      contactEmail: sanitizeString(params.contactEmail, BLUEPRINT_LIMITS.emailMax),
      teamSize: Math.max(1, Math.min(50000, Math.round(Number(params.teamSize) || 10))),
      moveInDate: sanitizeString(params.moveInDate, 20),
      leaseMonths: Math.max(1, Math.min(240, Math.round(Number(params.leaseMonths) || 12))),
      monthlyRentSnapshot: params.office.monthlyRent,
      message: sanitizeString(params.message, BLUEPRINT_LIMITS.inquiryMessageMax),
      status: 'submitted',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await logActivity({
      actorId: params.corporateUserId,
      actorName: cleanContact,
      actorRole: params.actorRole,
      actionType: 'INQUIRY_SUBMITTED',
      targetType: 'inquiry',
      targetId: id,
      summary: `${cleanCompany} submitted rental inquiry for "${params.office.title}".`,
    });

    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `inquiries/${id}`);
  }
}

export async function withdrawCorporateInquiry(params: {
  corporateUserId: string;
  actorName: string;
  actorRole: UserRole;
  inquiry: RentalInquiry;
}): Promise<void> {
  try {
    await updateDoc(doc(db, 'inquiries', params.inquiry.id), {
      status: 'withdrawn',
      updatedAt: serverTimestamp(),
    });

    await logActivity({
      actorId: params.corporateUserId,
      actorName: params.actorName,
      actorRole: params.actorRole,
      actionType: 'INQUIRY_WITHDRAWN',
      targetType: 'inquiry',
      targetId: params.inquiry.id,
      summary: `${params.inquiry.companyName} withdrew inquiry for "${params.inquiry.officeTitle}".`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `inquiries/${params.inquiry.id}`);
  }
}

export async function updateInquiryStatus(params: {
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  inquiry: RentalInquiry;
  status: InquiryStatus;
  note?: string;
  isAdminOverride?: boolean;
}): Promise<void> {
  const payload: Record<string, unknown> = {
    status: params.status,
    updatedAt: serverTimestamp(),
  };

  if (params.isAdminOverride) {
    if (params.note !== undefined) {
      payload.adminNote = sanitizeString(params.note, BLUEPRINT_LIMITS.inquiryNoteMax);
    }
  } else {
    payload.landlordNote = sanitizeString(params.note || '', BLUEPRINT_LIMITS.inquiryNoteMax);
  }

  try {
    await updateDoc(doc(db, 'inquiries', params.inquiry.id), payload);

    await logActivity({
      actorId: params.actorId,
      actorName: params.actorName,
      actorRole: params.actorRole,
      actionType: 'INQUIRY_STATUS_UPDATED',
      targetType: 'inquiry',
      targetId: params.inquiry.id,
      summary: `Updated inquiry for "${params.inquiry.officeTitle}" (${params.inquiry.companyName}) to ${params.status}.`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `inquiries/${params.inquiry.id}`);
  }
}

// -----------------------------------------------------------------------------
// Compliance Documents
// -----------------------------------------------------------------------------
export function subscribeOwnerDocuments(
  ownerId: string,
  onData: (docs: ComplianceDocument[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'documents'), where('ownerId', '==', ownerId));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => mapComplianceDocument(d.data(), d.id));
      onData(sortByDateDesc(rows, (d) => d.uploadedAt));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'documents');
      } catch (e) {
        if (onError && e instanceof Error) onError(e);
      }
    }
  );
}

export function subscribeAllDocumentsAdmin(
  onData: (docs: ComplianceDocument[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'documents'),
    (snap) => {
      const rows = snap.docs.map((d) => mapComplianceDocument(d.data(), d.id));
      onData(sortByDateDesc(rows, (d) => d.uploadedAt));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'documents');
      } catch (e) {
        if (onError && e instanceof Error) onError(e);
      }
    }
  );
}

export async function createComplianceDocument(params: {
  ownerId: string;
  ownerRole: UserRole;
  actorName: string;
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
}): Promise<string> {
  const id = generateSafeId('doc');
  const cleanTitle = sanitizeString(params.title, BLUEPRINT_LIMITS.docTitleMax);

  const payload: Record<string, unknown> = {
    id,
    ownerId: params.ownerId,
    ownerRole: params.ownerRole,
    organizationName: sanitizeString(params.organizationName, BLUEPRINT_LIMITS.companyNameMax),
    title: cleanTitle,
    category: sanitizeString(params.category, BLUEPRINT_LIMITS.docCategoryMax),
    fileName: sanitizeString(params.fileName, BLUEPRINT_LIMITS.fileNameMax),
    mimeType: sanitizeString(params.mimeType || 'application/pdf', BLUEPRINT_LIMITS.mimeTypeMax),
    fileSizeBytes: Math.max(1, Math.min(104857600, Math.round(params.fileSizeBytes || 1))),
    checksum: sanitizeString(params.checksum, BLUEPRINT_LIMITS.checksumMax),
    status: 'pending',
    uploadedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (params.propertyId?.trim()) {
    payload.propertyId = sanitizeString(params.propertyId, BLUEPRINT_LIMITS.idMax);
  }
  if (params.propertyTitle?.trim()) {
    payload.propertyTitle = sanitizeString(params.propertyTitle, BLUEPRINT_LIMITS.officeTitleMax);
  }
  if (params.referenceNumber?.trim()) {
    payload.referenceNumber = sanitizeString(params.referenceNumber, BLUEPRINT_LIMITS.referenceNumberMax);
  }

  try {
    await setDoc(doc(db, 'documents', id), payload);

    await logActivity({
      actorId: params.ownerId,
      actorName: params.actorName,
      actorRole: params.ownerRole,
      actionType: 'DOCUMENT_UPLOADED',
      targetType: 'document',
      targetId: id,
      summary: `Uploaded "${cleanTitle}" (${params.category}) for verification.`,
    });

    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `documents/${id}`);
  }
}

export async function adminReviewDocument(params: {
  adminId: string;
  adminName: string;
  document: ComplianceDocument;
  status: DocumentStatus;
  reviewNotes?: string;
}): Promise<void> {
  try {
    await updateDoc(doc(db, 'documents', params.document.id), {
      status: params.status,
      reviewNotes: sanitizeString(params.reviewNotes || '', BLUEPRINT_LIMITS.reviewNotesMax),
      reviewedBy: sanitizeString(params.adminName, BLUEPRINT_LIMITS.companyNameMax),
      updatedAt: serverTimestamp(),
    });

    await logActivity({
      actorId: params.adminId,
      actorName: params.adminName,
      actorRole: 'admin',
      actionType: 'DOCUMENT_REVIEWED',
      targetType: 'document',
      targetId: params.document.id,
      summary: `Marked document "${params.document.title}" as ${params.status}.`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `documents/${params.document.id}`);
  }
}

export async function deleteComplianceDocument(params: {
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  document: ComplianceDocument;
}): Promise<void> {
  try {
    await deleteDoc(doc(db, 'documents', params.document.id));

    await logActivity({
      actorId: params.actorId,
      actorName: params.actorName,
      actorRole: params.actorRole,
      actionType: 'DOCUMENT_DELETED',
      targetType: 'document',
      targetId: params.document.id,
      summary: `Deleted compliance document "${params.document.title}".`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `documents/${params.document.id}`);
  }
}

// -----------------------------------------------------------------------------
// Admin Flagship Portfolio Seeder (Real Firestore Documents)
// -----------------------------------------------------------------------------
export async function seedFlagshipPortfolio(params: {
  adminId: string;
  adminName: string;
}): Promise<number> {
  const existing = await getDocs(collection(db, 'offices'));
  if (!existing.empty) {
    return 0;
  }

  const samples: Array<OfficeFormInput & { id: string; approvalStatus: ApprovalStatus }> = [
    {
      id: 'off_hudson_skyline_42',
      landlordCompany: 'Meridian Institutional Holdings',
      title: 'One Hudson Skyline — 42nd Floor Executive Suite',
      city: 'New York',
      district: 'Midtown West',
      address: '420 West 34th Street, Floor 42, New York, NY 10001',
      buildingClass: 'Class A+',
      areaSqFt: 14200,
      capacity: 95,
      monthlyRent: 68500,
      minLeaseMonths: 36,
      description:
        'Full-floor trophy corporate headquarters featuring uninterrupted river-to-skyline curtain glass, bespoke white oak boardroom, private executive pantry, dual redundant 10 Gbps fiber risers, and acoustic focus rooms.',
      amenities: [
        '10 Gbps Dual Fiber',
        'Dedicated Executive Boardrooms',
        '24/7 Biometric Access',
        'LEED Platinum Certified',
        'Private Reception & Concierge',
        'Full Kitchen & Espresso Bar',
      ],
      imageUrls: [HERO_BANNER_IMAGE, ARCHITECTURAL_IMAGE_PRESETS[3].url],
      availabilityStatus: 'available',
      approvalStatus: 'approved',
    },
    {
      id: 'off_bishopsgate_corner_18',
      landlordCompany: 'Sterling Commercial Trust',
      title: '22 Financial Plaza — Corner Partner Floor',
      city: 'New York',
      district: 'Financial District',
      address: '22 Liberty Plaza, Suite 1800, New York, NY 10005',
      buildingClass: 'Class A+',
      areaSqFt: 8600,
      capacity: 54,
      monthlyRent: 44000,
      minLeaseMonths: 24,
      description:
        'Turnkey financial and advisory suite built with floor-to-ceiling acoustic glass partner offices, fluted walnut millwork, trading-grade redundant power, and direct concourse transit access.',
      amenities: [
        '10 Gbps Dual Fiber',
        'Dedicated Executive Boardrooms',
        '24/7 Biometric Access',
        'Backup Generator Power',
        'Private Reception & Concierge',
      ],
      imageUrls: [ARCHITECTURAL_IMAGE_PRESETS[0].url, HERO_BANNER_IMAGE],
      availabilityStatus: 'available',
      approvalStatus: 'approved',
    },
    {
      id: 'off_fulton_timber_loft',
      landlordCompany: 'Foundry District Properties',
      title: 'Fulton Market Heavy Timber & Brick Headquarters',
      city: 'Chicago',
      district: 'Fulton Market',
      address: '845 West Fulton Market, Floor 4, Chicago, IL 60607',
      buildingClass: 'Class A',
      areaSqFt: 11400,
      capacity: 82,
      monthlyRent: 34200,
      minLeaseMonths: 24,
      description:
        'Adaptive-reuse structural timber and brick loft engineered for high-velocity product, engineering, and design teams. Includes black steel-framed war rooms, open collaboration tables, and private bike vault.',
      amenities: [
        '10 Gbps Dual Fiber',
        'Acoustic Phone & Focus Pods',
        'Bike Storage & Shower Suites',
        'Full Kitchen & Espresso Bar',
        '24/7 Biometric Access',
      ],
      imageUrls: [ARCHITECTURAL_IMAGE_PRESETS[1].url, ARCHITECTURAL_IMAGE_PRESETS[4].url],
      availabilityStatus: 'available',
      approvalStatus: 'approved',
    },
    {
      id: 'off_embarcadero_pavilion',
      landlordCompany: 'Pacific Crest Real Estate',
      title: 'Presidio Atrium Campus — East Pavilion',
      city: 'San Francisco',
      district: 'SoMa / Embarcadero',
      address: '350 Spear Street, Pavilion B, San Francisco, CA 94105',
      buildingClass: 'Campus',
      areaSqFt: 19800,
      capacity: 140,
      monthlyRent: 89000,
      minLeaseMonths: 36,
      description:
        'Multi-level enterprise R&D wing anchored by a landscaped skylit atrium, acoustic timber balconies, town-hall assembly amphitheater, and underground EV fleet charging.',
      amenities: [
        'LEED Platinum Certified',
        'On-Site Parking & EV Charging',
        '10 Gbps Dual Fiber',
        'Dedicated Executive Boardrooms',
        'Bike Storage & Shower Suites',
        'Backup Generator Power',
      ],
      imageUrls: [ARCHITECTURAL_IMAGE_PRESETS[2].url, ARCHITECTURAL_IMAGE_PRESETS[4].url],
      availabilityStatus: 'available',
      approvalStatus: 'approved',
    },
    {
      id: 'off_backbay_turnkey_suite',
      landlordCompany: 'Beacon Hill Asset Partners',
      title: 'Copley Place Daylight Focus Suite 9B',
      city: 'Boston',
      district: 'Back Bay',
      address: '100 Huntington Avenue, Suite 9B, Boston, MA 02116',
      buildingClass: 'Class A',
      areaSqFt: 4800,
      capacity: 32,
      monthlyRent: 19600,
      minLeaseMonths: 12,
      description:
        'Move-in-ready regional corporate hub featuring six glass acoustic focus booths, linen acoustic wall treatments, motorized sit-stand oak workstations, and panoramic Back Bay views.',
      amenities: [
        'Acoustic Phone & Focus Pods',
        '10 Gbps Dual Fiber',
        '24/7 Biometric Access',
        'Full Kitchen & Espresso Bar',
      ],
      imageUrls: [ARCHITECTURAL_IMAGE_PRESETS[4].url, ARCHITECTURAL_IMAGE_PRESETS[3].url],
      availabilityStatus: 'available',
      approvalStatus: 'approved',
    },
  ];

  for (const item of samples) {
    const { id, approvalStatus, ...rest } = item;
    await setDoc(doc(db, 'offices', id), {
      id,
      landlordId: params.adminId,
      ...sanitizeOfficeFields(rest),
      approvalStatus,
      approvalNotes: 'Flagship portfolio listing verified by platform administration.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  await logActivity({
    actorId: params.adminId,
    actorName: params.adminName,
    actorRole: 'admin',
    actionType: 'PORTFOLIO_SEEDED',
    targetType: 'office',
    targetId: 'batch_flagship_5',
    summary: 'Published 5 flagship commercial office listings to the marketplace.',
  });

  return samples.length;
}
