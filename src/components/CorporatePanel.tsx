import React, { useState } from 'react';
import {
  Briefcase,
  Building2,
  ClipboardList,
  FileText,
  Search,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { withdrawCorporateInquiry } from '../services/marketplaceService';
import {
  BLUEPRINT_LIMITS,
  type ComplianceDocument,
  type RentalInquiry,
} from '../types/marketplace';
import { DocumentManager } from './DocumentManager';
import { StatusText } from './StatusText';

interface CorporatePanelProps {
  inquiries: RentalInquiry[];
  documents: ComplianceDocument[];
  onBrowseMarketplace: () => void;
}

type CorporateTab = 'applications' | 'documents' | 'profile';

export function CorporatePanel({
  inquiries,
  documents,
  onBrowseMarketplace,
}: CorporatePanelProps) {
  const { firebaseUser, profile, privateInfo, isAdmin, signInWithGoogle, saveContactInfo } = useAuth();
  const [activeTab, setActiveTab] = useState<CorporateTab>('applications');
  const [statusFilter, setStatusFilter] = useState<string>('all');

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
          <Briefcase className="w-10 h-10 text-slate-400 mx-auto" />
          <h2 className="text-xl font-semibold text-slate-900">Corporate Tenant Workspace</h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
            Sign in or register your corporate account with Google to submit rental inquiries, upload
            incorporation and tax documents, and track leasing approvals.
          </p>
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors"
          >
            Sign In / Register with Google
          </button>
        </div>
      </div>
    );
  }

  if (profile && profile.role === 'landlord' && !isAdmin) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
          <Building2 className="w-9 h-9 text-slate-400 mx-auto" />
          <h2 className="text-lg font-semibold text-slate-900">Registered as Commercial Landlord</h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Your account ({profile.companyName}) is configured for the Landlord Panel. You can still browse
            verified offices in the Marketplace.
          </p>
          <button
            type="button"
            onClick={onBrowseMarketplace}
            className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800"
          >
            Browse Office Spaces
          </button>
        </div>
      </div>
    );
  }

  const filteredInquiries = inquiries.filter((i) =>
    statusFilter === 'all' ? true : i.status === statusFilter
  );

  const activeInquiries = inquiries.filter((i) =>
    ['submitted', 'under_review', 'tour_scheduled'].includes(i.status)
  ).length;
  const approvedInquiries = inquiries.filter((i) => i.status === 'approved').length;
  const verifiedDocs = documents.filter((d) => d.status === 'verified').length;

  const handleWithdraw = async (inquiry: RentalInquiry) => {
    await withdrawCorporateInquiry({
      corporateUserId: firebaseUser.uid,
      actorName: profile?.displayName || firebaseUser.displayName || 'Corporate User',
      actorRole: profile?.role || 'corporate',
      inquiry,
    });
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileSavedMsg(null);
    try {
      await saveContactInfo({
        displayName: editDisplayName || profile?.displayName || 'User',
        companyName: editCompanyName || profile?.companyName || 'Organization',
        phone: editPhone,
        businessAddress: editAddress,
        registrationNumber: editRegNumber,
      });
      setProfileSavedMsg('Company contact profile updated.');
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
            <div className="text-xs text-slate-500">Corporate Tenant</div>
            <div className="text-base font-semibold text-slate-900 mt-0.5 truncate">
              {profile?.companyName || 'Company Workspace'}
            </div>
            <div className="text-xs text-slate-500 mt-1 truncate">
              {profile?.displayName || firebaseUser.displayName}
            </div>
            <div className="mt-3 pt-3 border-t border-slate-200 flex items-center justify-between">
              <StatusText status={profile?.accountStatus || 'active'} />
              <span className="text-xs text-slate-500">
                {profile?.isVerified ? 'Verified Org' : 'Standard'}
              </span>
            </div>
          </div>

          <nav className="bg-white border border-slate-200 rounded-xl p-2 space-y-1">
            <button
              type="button"
              onClick={() => setActiveTab('applications')}
              className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                activeTab === 'applications'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <ClipboardList className="w-4 h-4" />
                Rental Applications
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
                Company Documents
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
              Company Profile
            </button>
          </nav>

          <button
            type="button"
            onClick={onBrowseMarketplace}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-900 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors"
          >
            <Search className="w-4 h-4" />
            Discover Office Spaces
          </button>
        </aside>

        {/* Main Viewport */}
        <div className="flex-1 min-w-0 space-y-6">
          {/* Top Metric Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">Total Inquiries</div>
              <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
                {inquiries.length}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">Active Reviews</div>
              <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
                {activeInquiries}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">Lease Approved</div>
              <div className="text-2xl font-semibold font-mono tabular-nums text-emerald-700 mt-1">
                {approvedInquiries}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">Verified Docs</div>
              <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
                {verifiedDocs}/{documents.length}
              </div>
            </div>
          </div>

          {activeTab === 'applications' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Rental Inquiry & Application Tracker
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Real-time lease status updates and tour scheduling from commercial landlords.
                  </p>
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  aria-label="Filter inquiries by status"
                  className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg"
                >
                  <option value="all">All Statuses</option>
                  <option value="submitted">Submitted</option>
                  <option value="under_review">Under Review</option>
                  <option value="tour_scheduled">Tour Scheduled</option>
                  <option value="approved">Approved</option>
                  <option value="declined">Declined</option>
                  <option value="withdrawn">Withdrawn</option>
                </select>
              </div>

              {filteredInquiries.length === 0 ? (
                <div className="p-12 text-center">
                  <ClipboardList className="w-9 h-9 text-slate-300 mx-auto mb-3" />
                  <div className="text-sm font-medium text-slate-900">No rental inquiries yet</div>
                  <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                    Browse verified office listings in the Marketplace and submit an inquiry to initiate
                    leasing discussions.
                  </p>
                  <button
                    type="button"
                    onClick={onBrowseMarketplace}
                    className="mt-4 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800"
                  >
                    Browse Office Spaces
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                        <th className="py-3 px-6">Office Property</th>
                        <th className="py-3 px-4">Team / Move-In</th>
                        <th className="py-3 px-4">Term / Rent</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-6 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-sm">
                      {filteredInquiries.map((inq) => {
                        const canWithdraw = ['submitted', 'under_review', 'tour_scheduled'].includes(
                          inq.status
                        );
                        return (
                          <tr key={inq.id} className="hover:bg-slate-50/60">
                            <td className="py-4 px-6">
                              <div className="font-medium text-slate-900">{inq.officeTitle}</div>
                              <div className="text-xs text-slate-500 mt-0.5">{inq.officeCity}</div>
                              {inq.landlordNote && (
                                <div className="text-xs text-slate-700 mt-1.5 bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5">
                                  Landlord response: {inq.landlordNote}
                                </div>
                              )}
                            </td>
                            <td className="py-4 px-4 text-xs text-slate-700">
                              <div className="font-mono tabular-nums">{inq.teamSize} seats</div>
                              <div className="text-slate-500 font-mono tabular-nums mt-0.5">
                                {inq.moveInDate}
                              </div>
                            </td>
                            <td className="py-4 px-4 text-xs font-mono tabular-nums text-slate-700">
                              <div>${inq.monthlyRentSnapshot.toLocaleString()}/mo</div>
                              <div className="text-slate-500 mt-0.5">{inq.leaseMonths} months</div>
                            </td>
                            <td className="py-4 px-4">
                              <StatusText status={inq.status} />
                            </td>
                            <td className="py-4 px-6 text-right">
                              {canWithdraw ? (
                                <button
                                  type="button"
                                  onClick={() => void handleWithdraw(inq)}
                                  className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-md hover:bg-slate-100 whitespace-nowrap"
                                >
                                  Withdraw
                                </button>
                              ) : (
                                <span className="text-xs text-slate-400">Closed</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'documents' && (
            <DocumentManager
              ownerId={firebaseUser.uid}
              actorName={profile?.displayName || firebaseUser.displayName || 'Corporate User'}
              ownerRole="corporate"
              organizationName={profile?.companyName || 'Corporate Organization'}
              documents={documents}
              accountSuspended={profile?.accountStatus === 'suspended'}
            />
          )}

          {activeTab === 'profile' && (
            <form
              onSubmit={handleSaveProfile}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
            >
              <div>
                <h2 className="text-base font-semibold text-slate-900">Corporate Account & Registration</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Contact and corporate registration data is stored in an isolated private record.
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
                  <label className="block text-xs font-medium text-slate-700 mb-1">Company Name</label>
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
                  <label className="block text-xs font-medium text-slate-700 mb-1">Corporate Email</label>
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
                    Corporate Registration / Tax ID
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
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Headquarters Address
                  </label>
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
                  {savingProfile ? 'Saving...' : 'Save Company Profile'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
