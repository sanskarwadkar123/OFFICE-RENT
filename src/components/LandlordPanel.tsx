import React, { useState } from 'react';
import {
  Building2,
  ClipboardCheck,
  Edit3,
  FileText,
  Plus,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  createOfficeListing,
  deleteOfficeListing,
  type OfficeFormInput,
  updateInquiryStatus,
  updateOfficeAvailability,
  updateOfficeListing,
} from '../services/marketplaceService';
import {
  type AvailabilityStatus,
  BLUEPRINT_LIMITS,
  type ComplianceDocument,
  type InquiryStatus,
  type OfficeListing,
  type RentalInquiry,
} from '../types/marketplace';
import { DocumentManager } from './DocumentManager';
import { OfficeFormModal } from './OfficeFormModal';
import { ResilientImage } from './ResilientImage';
import { StatusText } from './StatusText';

interface LandlordPanelProps {
  offices: OfficeListing[];
  inquiries: RentalInquiry[];
  documents: ComplianceDocument[];
}

type LandlordTab = 'listings' | 'inquiries' | 'documents' | 'profile';

export function LandlordPanel({ offices, inquiries, documents }: LandlordPanelProps) {
  const { firebaseUser, profile, privateInfo, isAdmin, signInWithGoogle, saveContactInfo } = useAuth();
  const [activeTab, setActiveTab] = useState<LandlordTab>('listings');
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingOffice, setEditingOffice] = useState<OfficeListing | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [actionError, setActionError] = useState<string | null>(null);

  const [editDisplayName, setEditDisplayName] = useState(profile?.displayName || '');
  const [editCompanyName, setEditCompanyName] = useState(profile?.companyName || '');
  const [editPhone, setEditPhone] = useState(privateInfo?.phone || '');
  const [editAddress, setEditAddress] = useState(privateInfo?.businessAddress || '');
  const [editRegNumber, setEditRegNumber] = useState(privateInfo?.registrationNumber || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSavedMsg, setProfileSavedMsg] = useState<string | null>(null);

  if (!firebaseUser) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <div className="bg-white border border-slate-200 rounded-xl p-8 sm:p-10 text-center space-y-4">
          <Building2 className="w-10 h-10 text-slate-400 mx-auto" />
          <h2 className="text-xl font-semibold text-slate-900">Commercial Landlord Portal</h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
            Register or sign in with your commercial landlord Google account to list office spaces,
            manage floor availability, upload property deeds, and respond to corporate inquiries.
          </p>
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors"
          >
            Landlord Sign In / Register
          </button>
        </div>
      </div>
    );
  }

  if (profile && profile.role === 'corporate' && !isAdmin) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
          <Building2 className="w-9 h-9 text-slate-400 mx-auto" />
          <h2 className="text-lg font-semibold text-slate-900">Landlord Access Restricted</h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Your signed-in account ({profile.companyName}) is registered as a Corporate Tenant. To publish
            and manage commercial properties, sign in with a Landlord account or request a role update from
            platform administration.
          </p>
        </div>
      </div>
    );
  }

  const approvedListings = offices.filter((o) => o.approvalStatus === 'approved').length;
  const pendingListings = offices.filter((o) => o.approvalStatus === 'pending_review').length;
  const openInquiries = inquiries.filter((i) =>
    ['submitted', 'under_review', 'tour_scheduled'].includes(i.status)
  ).length;

  const handleSaveOffice = async (input: OfficeFormInput) => {
    if (editingOffice) {
      await updateOfficeListing({
        actorId: firebaseUser.uid,
        actorName: profile?.displayName || firebaseUser.displayName || 'Landlord',
        actorRole: profile?.role || 'landlord',
        officeId: editingOffice.id,
        input,
        isAdminAction: isAdmin,
      });
    } else {
      await createOfficeListing({
        actorId: firebaseUser.uid,
        actorName: profile?.displayName || firebaseUser.displayName || 'Landlord',
        actorRole: profile?.role || 'landlord',
        input,
        autoApproveAsAdmin: isAdmin,
      });
    }
  };

  const handleAvailabilityChange = async (office: OfficeListing, next: AvailabilityStatus) => {
    setActionError(null);
    try {
      await updateOfficeAvailability({
        actorId: firebaseUser.uid,
        actorName: profile?.displayName || firebaseUser.displayName || 'Landlord',
        actorRole: profile?.role || 'landlord',
        office,
        availabilityStatus: next,
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to update availability.');
    }
  };

  const handleDeleteOffice = async (office: OfficeListing) => {
    setActionError(null);
    try {
      await deleteOfficeListing({
        actorId: firebaseUser.uid,
        actorName: profile?.displayName || firebaseUser.displayName || 'Landlord',
        actorRole: profile?.role || 'landlord',
        office,
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to delete listing.');
    }
  };

  const handleInquiryAction = async (inquiry: RentalInquiry, status: InquiryStatus) => {
    setActionError(null);
    try {
      await updateInquiryStatus({
        actorId: firebaseUser.uid,
        actorName: profile?.displayName || firebaseUser.displayName || 'Landlord',
        actorRole: profile?.role || 'landlord',
        inquiry,
        status,
        note: noteDrafts[inquiry.id] ?? inquiry.landlordNote ?? '',
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to update inquiry.');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileSavedMsg(null);
    try {
      await saveContactInfo({
        displayName: editDisplayName || profile?.displayName || 'Landlord',
        companyName: editCompanyName || profile?.companyName || 'Asset Group',
        phone: editPhone,
        businessAddress: editAddress,
        registrationNumber: editRegNumber,
      });
      setProfileSavedMsg('Landlord profile updated.');
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Sidebar Navigation (256px) */}
        <aside className="lg:w-64 shrink-0 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs text-slate-500">Landlord Portfolio</div>
            <div className="text-base font-semibold text-slate-900 mt-0.5 truncate">
              {profile?.companyName || 'Commercial Portfolio'}
            </div>
            <div className="text-xs text-slate-500 mt-1 truncate">
              {profile?.displayName || firebaseUser.displayName}
            </div>
            <div className="mt-3 pt-3 border-t border-slate-200 flex items-center justify-between">
              <StatusText status={profile?.accountStatus || 'active'} />
              <span className="text-xs text-slate-500">
                {profile?.isVerified ? 'Verified Landlord' : 'Pending KYC'}
              </span>
            </div>
          </div>

          <nav className="bg-white border border-slate-200 rounded-xl p-2 space-y-1">
            <button
              type="button"
              onClick={() => setActiveTab('listings')}
              className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                activeTab === 'listings'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Building2 className="w-4 h-4" />
                My Office Listings
              </span>
              <span className="text-xs font-mono tabular-nums opacity-80">{offices.length}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('inquiries')}
              className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                activeTab === 'inquiries'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <ClipboardCheck className="w-4 h-4" />
                Corporate Inquiries
              </span>
              <span className="text-xs font-mono tabular-nums opacity-80">{inquiries.length}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('documents')}
              className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                activeTab === 'documents'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <FileText className="w-4 h-4" />
                Property Documents
              </span>
              <span className="text-xs font-mono tabular-nums opacity-80">{documents.length}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setEditDisplayName(profile?.displayName || '');
                setEditCompanyName(profile?.companyName || '');
                setEditPhone(privateInfo?.phone || '');
                setEditAddress(privateInfo?.businessAddress || '');
                setEditRegNumber(privateInfo?.registrationNumber || '');
                setActiveTab('profile');
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                activeTab === 'profile'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <UserCheck className="w-4 h-4" />
              Portfolio Profile
            </button>
          </nav>

          <button
            type="button"
            disabled={profile?.accountStatus === 'suspended'}
            onClick={() => {
              setEditingOffice(null);
              setFormModalOpen(true);
            }}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-xl hover:bg-slate-800 disabled:opacity-50 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Office Listing
          </button>
        </aside>

        {/* Main Viewport */}
        <div className="flex-1 min-w-0 space-y-6">
          {/* Metric Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">Total Properties</div>
              <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
                {offices.length}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">Live Approved</div>
              <div className="text-2xl font-semibold font-mono tabular-nums text-emerald-700 mt-1">
                {approvedListings}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">Awaiting Approval</div>
              <div className="text-2xl font-semibold font-mono tabular-nums text-amber-700 mt-1">
                {pendingListings}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">Open Inquiries</div>
              <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
                {openInquiries}
              </div>
            </div>
          </div>

          {actionError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {actionError}
            </div>
          )}

          {activeTab === 'listings' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Managed Office Inventory & Approval Status
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Toggle availability on approved listings or edit details for re-verification.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={profile?.accountStatus === 'suspended'}
                  onClick={() => {
                    setEditingOffice(null);
                    setFormModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  New Listing
                </button>
              </div>

              {offices.length === 0 ? (
                <div className="p-12 text-center">
                  <Building2 className="w-9 h-9 text-slate-300 mx-auto mb-3" />
                  <div className="text-sm font-medium text-slate-900">No office properties listed yet</div>
                  <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                    Publish your first commercial office floor with pricing, amenities, and architectural
                    photography.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingOffice(null);
                      setFormModalOpen(true);
                    }}
                    className="mt-4 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800"
                  >
                    Create First Office Listing
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {offices.map((office) => (
                    <div
                      key={office.id}
                      className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-5 hover:bg-slate-50/50 transition-colors"
                    >
                      <div className="flex items-start gap-4 min-w-0">
                        <div className="w-24 h-20 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
                          <ResilientImage
                            src={office.imageUrls[0]}
                            alt={office.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
                            <span>
                              {office.city} · {office.district} · {office.buildingClass}
                            </span>
                            <span aria-hidden="true">·</span>
                            <StatusText status={office.approvalStatus} />
                          </div>
                          <h3 className="text-sm font-semibold text-slate-900 truncate">{office.title}</h3>
                          <div className="text-xs font-mono tabular-nums text-slate-600 mt-1">
                            ${office.monthlyRent.toLocaleString()}/mo · {office.areaSqFt.toLocaleString()} sq ft ·{' '}
                            {office.capacity} seats
                          </div>
                          {office.approvalNotes && (
                            <div className="text-xs text-slate-600 mt-1.5">
                              Admin feedback: {office.approvalNotes}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        {office.approvalStatus === 'approved' && (
                          <select
                            value={office.availabilityStatus}
                            onChange={(e) =>
                              void handleAvailabilityChange(office, e.target.value as AvailabilityStatus)
                            }
                            aria-label={`Availability for ${office.title}`}
                            className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg"
                          >
                            <option value="available">Available</option>
                            <option value="reserved">Reserved</option>
                            <option value="leased">Leased</option>
                            <option value="maintenance">Maintenance</option>
                          </select>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingOffice(office);
                            setFormModalOpen(true);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-100"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteOffice(office)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-rose-700 border border-rose-200 rounded-lg hover:bg-rose-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'inquiries' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200">
                <h2 className="text-base font-semibold text-slate-900">Corporate Rental Inquiries</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Review tenant requirements, schedule site tours, and approve or decline applications.
                </p>
              </div>

              {inquiries.length === 0 ? (
                <div className="p-12 text-center">
                  <ClipboardCheck className="w-9 h-9 text-slate-300 mx-auto mb-3" />
                  <div className="text-sm font-medium text-slate-900">No corporate inquiries received yet</div>
                  <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                    Once corporate teams request tours or leases for your approved spaces, they will appear here.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {inquiries.map((inq) => {
                    const isTerminal = ['approved', 'declined', 'withdrawn'].includes(inq.status);
                    return (
                      <div key={inq.id} className="p-6 space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                              <span>{inq.officeTitle}</span>
                              <span aria-hidden="true">·</span>
                              <StatusText status={inq.status} />
                            </div>
                            <h3 className="text-sm font-semibold text-slate-900">
                              {inq.companyName} — {inq.contactName}
                            </h3>
                            <div className="text-xs text-slate-500 mt-0.5">
                              {inq.contactEmail} ·{' '}
                              <span className="font-mono tabular-nums">
                                {inq.teamSize} seats · {inq.leaseMonths} mo · Move-in {inq.moveInDate}
                              </span>
                            </div>
                          </div>
                          <div className="text-sm font-semibold font-mono tabular-nums text-slate-900">
                            ${inq.monthlyRentSnapshot.toLocaleString()}/mo
                          </div>
                        </div>

                        <p className="text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                          {inq.message}
                        </p>

                        {!isTerminal ? (
                          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                            <input
                              type="text"
                              maxLength={BLUEPRINT_LIMITS.inquiryNoteMax}
                              value={noteDrafts[inq.id] ?? inq.landlordNote ?? ''}
                              onChange={(e) =>
                                setNoteDrafts((prev) => ({ ...prev, [inq.id]: e.target.value }))
                              }
                              placeholder="Add tour instructions or lease response note..."
                              className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                            />
                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => void handleInquiryAction(inq, 'under_review')}
                                className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-100"
                              >
                                Mark Review
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleInquiryAction(inq, 'tour_scheduled')}
                                className="px-3 py-1.5 text-xs font-medium text-slate-900 border border-slate-300 rounded-lg hover:bg-slate-100"
                              >
                                Schedule Tour
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleInquiryAction(inq, 'approved')}
                                className="px-3 py-1.5 text-xs font-medium text-white bg-emerald-700 rounded-lg hover:bg-emerald-800"
                              >
                                Approve Lease
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleInquiryAction(inq, 'declined')}
                                className="px-3 py-1.5 text-xs font-medium text-rose-700 border border-rose-200 rounded-lg hover:bg-rose-50"
                              >
                                Decline
                              </button>
                            </div>
                          </div>
                        ) : (
                          inq.landlordNote && (
                            <div className="text-xs text-slate-600">
                              Recorded landlord note: {inq.landlordNote}
                            </div>
                          )
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'documents' && (
            <DocumentManager
              ownerId={firebaseUser.uid}
              actorName={profile?.displayName || firebaseUser.displayName || 'Landlord'}
              ownerRole="landlord"
              organizationName={profile?.companyName || 'Landlord Portfolio'}
              documents={documents}
              landlordProperties={offices}
              accountSuspended={profile?.accountStatus === 'suspended'}
            />
          )}

          {activeTab === 'profile' && (
            <form
              onSubmit={handleSaveProfile}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
            >
              <div>
                <h2 className="text-base font-semibold text-slate-900">Landlord Organization Profile</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Manage portfolio entity details and broker contact information.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    maxLength={BLUEPRINT_LIMITS.displayNameMax}
                    value={editDisplayName}
                    onChange={(e) => setEditDisplayName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Property / Asset Group Name
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={BLUEPRINT_LIMITS.companyNameMax}
                    value={editCompanyName}
                    onChange={(e) => setEditCompanyName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Business Email</label>
                  <input
                    type="email"
                    disabled
                    value={privateInfo?.email || firebaseUser.email || ''}
                    className="w-full px-3 py-2 text-sm bg-slate-50 text-slate-500 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Phone Number</label>
                  <input
                    type="tel"
                    maxLength={BLUEPRINT_LIMITS.phoneMax}
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    License / Asset Reg ID
                  </label>
                  <input
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.registrationNumberMax}
                    value={editRegNumber}
                    onChange={(e) => setEditRegNumber(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Office Address</label>
                  <input
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.businessAddressMax}
                    value={editAddress}
                    onChange={(e) => setEditAddress(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              {profileSavedMsg && (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                  {profileSavedMsg}
                </div>
              )}

              <div className="flex justify-end pt-2 border-t border-slate-200">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-5 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50"
                >
                  {savingProfile ? 'Saving...' : 'Save Landlord Profile'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {formModalOpen && (
        <OfficeFormModal
          initialOffice={editingOffice}
          defaultCompanyName={profile?.companyName || 'Commercial Portfolio'}
          isAdminMode={isAdmin}
          onClose={() => {
            setFormModalOpen(false);
            setEditingOffice(null);
          }}
          onSave={handleSaveOffice}
        />
      )}
    </div>
  );
}
