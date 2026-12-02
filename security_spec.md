# Security Specification & Dirty Dozen Payloads

## 1. Data Invariants
1. **Role Integrity**: No user may self-assign `role: "admin"` or set `isVerified: true` on `/users/{userId}` during creation or update.
2. **PII Isolation**: Email, phone, and business address live in `/users/{userId}/private/info` and are readable only by the owner or an Admin.
3. **Property Approval Gate**: Landlords may only create `/offices/{officeId}` with `approvalStatus: "pending_review"`. Only Admins can transition `approvalStatus` to `"approved"`, `"rejected"`, or `"changes_requested"`.
4. **Inquiry Integrity**: A corporate rental inquiry in `/inquiries/{inquiryId}` must reference an existing, approved office in `/offices/{officeId}` and match that office's `landlordId`.
5. **Terminal Inquiry Locking**: Inquiries in terminal states (`approved`, `declined`, `withdrawn`) cannot be modified by corporate users or landlords.
6. **Document Verification Lock**: Documents in `/documents/{documentId}` start as `pending`. Once `verified` by an Admin, the owner cannot mutate or delete the document.
7. **Server Timestamps**: All `createdAt`, `updatedAt`, and `uploadedAt` fields must equal `request.time`.

## 2. The Dirty Dozen Adversarial Payloads
1. **Admin Self-Escalation**: `POST /users/attacker` with `{ role: "admin", isVerified: true }`.
2. **Unverified Email Spoof**: Signed-in user with `email_verified: false` attempting any write.
3. **Shadow Ghost Field Injection**: `POST /offices/off1` with extra `{ isFeatured: true, internalScore: 999 }`.
4. **Landlord Self-Approval**: Landlord creating `/offices/off2` with `approvalStatus: "approved"`.
5. **Cross-Landlord Hijack**: Landlord B updating `/offices/off_owned_by_A` availability.
6. **ID Poisoning**: Creating `/offices/${'a'.repeat(500)}` or `/offices/bad$id`.
7. **Orphaned Inquiry**: Creating `/inquiries/inq1` pointing to non-existent `officeId: "missing"`.
8. **Spoofed Landlord on Inquiry**: Creating `/inquiries/inq2` with `landlordId: "attacker"` while `officeId` belongs to `"landlordA"`.
9. **Corporate Self-Approval of Inquiry**: Corporate tenant updating `/inquiries/inq1` to `status: "approved"`.
10. **Terminal Inquiry Tampering**: Corporate user modifying an already `declined` inquiry back to `submitted`.
11. **Document Self-Verification**: Landlord updating `/documents/doc1` `status` from `pending` to `verified`.
12. **PII Scraping / Blanket List**: Non-admin user attempting `list` on `/users` or `get` on `/users/otherUser/private/info`.
