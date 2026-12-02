/**
 * Dirty Dozen Security Rules Verification Spec
 * Run with Firebase Emulator Suite when testing locally.
 */
export const dirtyDozenPayloads = [
  {
    name: 'Admin Self-Escalation on /users',
    path: '/users/attacker1',
    operation: 'create',
    payload: { uid: 'attacker1', displayName: 'Mallory', companyName: 'Evil Corp', role: 'admin', accountStatus: 'active', isVerified: true }
  },
  {
    name: 'Unverified Email Spoof',
    path: '/offices/office1',
    operation: 'create',
    auth: { uid: 'u1', token: { email: 'sanskarwadkar123@gmail.com', email_verified: false } }
  },
  {
    name: 'Shadow Ghost Field Injection',
    path: '/offices/office2',
    operation: 'create',
    payload: { id: 'office2', isFeatured: true, internalScore: 999 }
  },
  {
    name: 'Landlord Self-Approval',
    path: '/offices/office3',
    operation: 'create',
    payload: { id: 'office3', landlordId: 'landlord1', approvalStatus: 'approved' }
  },
  {
    name: 'Cross-Landlord Hijack',
    path: '/offices/officeOwnedByA',
    operation: 'update',
    auth: { uid: 'landlordB', token: { email_verified: true } },
    payload: { availabilityStatus: 'leased' }
  },
  {
    name: 'ID Poisoning',
    path: '/offices/bad$id_poison',
    operation: 'create',
    payload: { id: 'bad$id_poison' }
  },
  {
    name: 'Orphaned Inquiry',
    path: '/inquiries/inq1',
    operation: 'create',
    payload: { id: 'inq1', officeId: 'nonexistent', corporateUserId: 'corp1' }
  },
  {
    name: 'Spoofed Landlord on Inquiry',
    path: '/inquiries/inq2',
    operation: 'create',
    payload: { id: 'inq2', officeId: 'officeOwnedByA', landlordId: 'attackerUid', corporateUserId: 'corp1' }
  },
  {
    name: 'Corporate Self-Approval of Inquiry',
    path: '/inquiries/inq1',
    operation: 'update',
    auth: { uid: 'corp1', token: { email_verified: true } },
    payload: { status: 'approved' }
  },
  {
    name: 'Terminal Inquiry Tampering',
    path: '/inquiries/declinedInq',
    operation: 'update',
    auth: { uid: 'corp1', token: { email_verified: true } },
    payload: { status: 'submitted' }
  },
  {
    name: 'Document Self-Verification',
    path: '/documents/doc1',
    operation: 'update',
    auth: { uid: 'landlord1', token: { email_verified: true } },
    payload: { status: 'verified' }
  },
  {
    name: 'PII Blanket Read on /users',
    path: '/users',
    operation: 'list',
    auth: { uid: 'corp1', token: { email_verified: true } }
  }
];
