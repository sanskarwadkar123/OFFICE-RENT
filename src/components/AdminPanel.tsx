import React, { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Building2,
  CheckCircle2,
  ClipboardList,
  Edit3,
  FileCheck2,
  Plus,
  Shield,
  Sparkles,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  adminModerateOffice,
  adminReviewDocument,
  adminUpdateUser,
  createOfficeListing,
  deleteComplianceDocument,
  deleteOfficeListing,
  type OfficeFormInput,
  seedFlagshipPortfolio,
  updateInquiryStatus,
  updateOfficeListing,
} from '../services/marketplaceService';
import {
  type ActivityLog,
  type ApprovalStatus,
  BLUEPRINT_LIMITS,
  type ComplianceDocument,
  type InquiryStatus,
  type OfficeListing,
  type RentalInquiry,
  type UserProfile,
  type UserRole,
} from '../types/marketplace';
import { formatFileSize } from '../utils/documentCache';
import { OfficeFormModal } from './OfficeFormModal';
import { ResilientImage } from './ResilientImage';
import { StatusText } from './StatusText';

interface AdminPanelProps {
  offices: OfficeListing[];
  inquiries: RentalInquiry[];
  documents: ComplianceDocument[];
  users: UserProfile[];
  activityLogs: ActivityLog[];
}

type AdminTab = 'overview' | 'properties' | 'inquiries' | 'documents' | 'users' | 'activity';

export function AdminPanel({
  offices,
  inquiries,
  documents,
  users,
  activityLogs,
}: AdminPanelProps) {
  const { firebaseUser, profile, isAdmin, signInWithGoogle } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [propertyFilter, setPropertyFilter] = useState<string>('all');
  const [docFilter, setDocFilter] = useState<string>('all');
  const [userFilter, setUserFilter] = useState<string>('all');

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingOffice, setEditingOffice] = useState<OfficeListing | null>(null);
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [adminError, setAdminError] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);

  const stats = useMemo(() => {
    const pendingOffices = offices.filter((o) => o.approvalStatus === 'pending_review').length;
    const approvedOffices = offices.filter((o) => o.approvalStatus === 'approved').length;
    const pendingDocs = documents.filter((d) => d.status === 'pending').length;
    const openInquiries = inquiries.filter((i) =>
      ['submitted', 'under_review', 'tour_scheduled'].includes(i.status)
    ).length;
    const corporateUsers = users.filter((u) => u.role === 'corporate').length;
    const landlordUsers = users.filter((u) => u.role === 'landlord').length;
    const totalPortfolioRent = offices
      .filter((o) => o.approvalStatus === 'approved')
      .reduce((sum, o) => sum + o.monthlyRent, 0);

    return {
      pendingOffices,
      approvedOffices,
      pendingDocs,
      openInquiries,
      corporateUsers,
      landlordUsers,
      totalPortfolioRent,
    };
  }, [offices, documents, inquiries, users]);

  if (!firebaseUser) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <div className="bg-white border border-slate-200 rounded-xl p-8 sm:p-10 text-center space-y-4">
          <Shield className="w-10 h-10 text-slate-400 mx-auto" />
          <h2 className="text-xl font-semibold text-slate-900">Platform Administration Console</h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Sign in with an authorized administrator account to moderate property submissions, verify
            compliance documents, and govern platform users.
          </p>
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800"
          >
            Sign In with Google
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
          <Shield className="w-10 h-10 text-rose-500 mx-auto" />
          <h2 className="text-lg font-semibold text-slate-900">Administrator Privileges Required</h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Your signed-in account ({firebaseUser.email}) does not hold platform administrator permissions.
            Use the Corporate or Landlord panels for your organization&apos;s workflows.
          </p>
        </div>
      </div>
    );
  }

  const adminName = profile?.displayName || firebaseUser.displayName || 'Platform Admin';

  const handleSeedPortfolio = async () => {
    setSeeding(true);
    setAdminError(null);
    try {
      await seedFlagshipPortfolio({
        adminId: firebaseUser.uid,
        adminName,
      });
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Unable to seed sample properties.');
    } finally {
      setSeeding(false);
    }
  };

  const handleSaveOffice = async (input: OfficeFormInput) => {
    if (editingOffice) {
      await updateOfficeListing({
        actorId: firebaseUser.uid,
        actorName: adminName,
        actorRole: 'admin',
        officeId: editingOffice.id,
        input,
        isAdminAction: true,
      });
    } else {
      await createOfficeListing({
        actorId: firebaseUser.uid,
        actorName: adminName,
        actorRole: 'admin',
        input,
        autoApproveAsAdmin: true,
      });
    }
  };

  const handleModerateOffice = async (office: OfficeListing, status: ApprovalStatus) => {
    setAdminError(null);
    try {
      await adminModerateOffice({
        adminId: firebaseUser.uid,
        adminName,
        office,
        approvalStatus: status,
        approvalNotes: reviewNotes[office.id] ?? office.approvalNotes ?? '',
      });
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Failed to update approval status.');
    }
  };

  const handleDeleteOffice = async (office: OfficeListing) => {
    setAdminError(null);
    try {
      await deleteOfficeListing({
        actorId: firebaseUser.uid,
        actorName: adminName,
        actorRole: 'admin',
        office,
      });
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Failed to delete listing.');
    }
  };

  const handleReviewDoc = async (docItem: ComplianceDocument, status: 'verified' | 'rejected') => {
    setAdminError(null);
    try {
      await adminReviewDocument({
        adminId: firebaseUser.uid,
        adminName,
        document: docItem,
        status,
        reviewNotes: reviewNotes[docItem.id] ?? docItem.reviewNotes ?? '',
      });
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Failed to update document status.');
    }
  };

  const handleDeleteDoc = async (docItem: ComplianceDocument) => {
    setAdminError(null);
    try {
      await deleteComplianceDocument({
        actorId: firebaseUser.uid,
        actorName: adminName,
        actorRole: 'admin',
        document: docItem,
      });
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Failed to remove document.');
    }
  };

  const handleAdminInquiryStatus = async (inquiry: RentalInquiry, status: InquiryStatus) => {
    setAdminError(null);
    try {
      await updateInquiryStatus({
        actorId: firebaseUser.uid,
        actorName: adminName,
        actorRole: 'admin',
        inquiry,
        status,
        note: reviewNotes[inquiry.id] ?? inquiry.adminNote ?? '',
        isAdminOverride: true,
      });
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Failed to update booking/inquiry.');
    }
  };

  const filteredOffices = offices.filter((o) =>
    propertyFilter === 'all' ? true : o.approvalStatus === propertyFilter
  );
  const filteredDocs = documents.filter((d) =>
    docFilter === 'all' ? true : d.status === docFilter
  );
  const filteredUsers = users.filter((u) =>
    userFilter === 'all' ? true : u.role === userFilter
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Admin Sidebar (256px) */}
        <aside className="lg:w-64 shrink-0 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs text-slate-500">Platform Governance</div>
            <div className="text-base font-semibold text-slate-900 mt-0.5 truncate">{adminName}</div>
            <div className="text-xs text-slate-500 mt-1 truncate">{firebaseUser.email}</div>
          </div>

          <nav className="bg-white border border-slate-200 rounded-xl p-2 space-y-1">
            {[
              { id: 'overview', label: 'Platform Overview', icon: BarChart3, count: undefined },
              {
                id: 'properties',
                label: 'Properties & Approvals',
                icon: Building2,
                count: stats.pendingOffices || offices.length,
              },
              {
                id: 'inquiries',
                label: 'Inquiries & Bookings',
                icon: ClipboardList,
                count: inquiries.length,
              },
              {
                id: 'documents',
                label: 'Document Verification',
                icon: FileCheck2,
                count: stats.pendingDocs || documents.length,
              },
              { id: 'users', label: 'Users & Landlords', icon: Users, count: users.length },
              { id: 'activity', label: 'Activity Audit Log', icon: Activity, count: activityLogs.length },
            ].map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id as AdminTab)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                    active ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.count !== undefined && (
                    <span className="text-xs font-mono tabular-nums opacity-80">{item.count}</span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => {
                setEditingOffice(null);
                setFormModalOpen(true);
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-xl hover:bg-slate-800 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Office Listing
            </button>
            {offices.length === 0 && (
              <button
                type="button"
                disabled={seeding}
                onClick={() => void handleSeedPortfolio()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-xl hover:bg-slate-50"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {seeding ? 'Publishing...' : 'Publish 5 Flagship Offices'}
              </button>
            )}
          </div>
        </aside>

        {/* Main Admin Content */}
        <div className="flex-1 min-w-0 space-y-6">
          {adminError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {adminError}
            </div>
          )}

          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Overall KPI Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500">Approved Office Inventory</div>
                  <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
                    {stats.approvedOffices}
                  </div>
                  <div className="text-xs text-amber-700 mt-1 font-mono tabular-nums">
                    {stats.pendingOffices} pending review
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500">Active Platform Accounts</div>
                  <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
                    {users.length}
                  </div>
                  <div className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
                    {stats.corporateUsers} corporate · {stats.landlordUsers} landlords
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500">Rental Inquiries</div>
                  <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
                    {inquiries.length}
                  </div>
                  <div className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
                    {stats.openInquiries} active workflows
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500">Monthly Lease Volume</div>
                  <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
                    ${stats.totalPortfolioRent.toLocaleString()}
                  </div>
                  <div className="text-xs text-amber-700 mt-1 font-mono tabular-nums">
                    {stats.pendingDocs} docs awaiting check
                  </div>
                </div>
              </div>

              {/* Action Queues Split */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-slate-900">Pending Property Approvals</h3>
                    <button
                      type="button"
                      onClick={() => {
                        setPropertyFilter('pending_review');
                        setActiveTab('properties');
                      }}
                      className="text-xs font-medium text-slate-600 hover:text-slate-900"
                    >
                      Manage Queue
                    </button>
                  </div>
                  <div className="divide-y divide-slate-200">
                    {offices.filter((o) => o.approvalStatus === 'pending_review').length === 0 ? (
                      <div className="p-6 text-xs text-slate-500">
                        All landlord property submissions have been reviewed.
                      </div>
                    ) : (
                      offices
                        .filter((o) => o.approvalStatus === 'pending_review')
                        .slice(0, 4)
                        .map((o) => (
                          <div key={o.id} className="p-4 flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <div className="text-sm font-medium text-slate-900 truncate">{o.title}</div>
                              <div className="text-xs text-slate-500 mt-0.5">
                                {o.landlordCompany} · {o.city}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => void handleModerateOffice(o, 'approved')}
                                className="px-2.5 py-1 text-xs font-medium text-white bg-emerald-700 rounded-md hover:bg-emerald-800"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleModerateOffice(o, 'rejected')}
                                className="px-2.5 py-1 text-xs font-medium text-rose-700 border border-rose-200 rounded-md hover:bg-rose-50"
                              >
                                Reject
                              </button>
                            </div>
                          </div>
                        ))
                    )}
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-slate-900">Recent Platform Activity</h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab('activity')}
                      className="text-xs font-medium text-slate-600 hover:text-slate-900"
                    >
                      View All
                    </button>
                  </div>
                  <div className="divide-y divide-slate-200">
                    {activityLogs.length === 0 ? (
                      <div className="p-6 text-xs text-slate-500">No activity recorded yet.</div>
                    ) : (
                      activityLogs.slice(0, 5).map((log) => (
                        <div key={log.id} className="p-4">
                          <div className="text-xs font-medium text-slate-900">{log.summary}</div>
                          <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                            {log.actorName} ({log.actorRole}) ·{' '}
                            {log.createdAt ? log.createdAt.toLocaleString() : 'Just now'}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'properties' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    All Office Listings & Moderation
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Approve, reject, edit, or remove landlord and platform listings.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={propertyFilter}
                    onChange={(e) => setPropertyFilter(e.target.value)}
                    className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg"
                  >
                    <option value="all">All Approval States</option>
                    <option value="pending_review">Pending Approval</option>
                    <option value="approved">Approved</option>
                    <option value="changes_requested">Changes Requested</option>
                    <option value="rejected">Rejected</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingOffice(null);
                      setFormModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Office
                  </button>
                </div>
              </div>

              <div className="divide-y divide-slate-200">
                {filteredOffices.length === 0 ? (
                  <div className="p-10 text-center text-sm text-slate-500">
                    No properties match this approval filter.
                  </div>
                ) : (
                  filteredOffices.map((office) => (
                    <div key={office.id} className="p-5 space-y-3">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="flex items-start gap-4 min-w-0">
                          <div className="w-24 h-18 rounded-lg overflow-hidden border border-slate-200 shrink-0">
                            <ResilientImage
                              src={office.imageUrls[0]}
                              alt={office.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
                              <span>
                                {office.landlordCompany} · {office.city} · {office.buildingClass}
                              </span>
                              <span aria-hidden="true">·</span>
                              <StatusText status={office.approvalStatus} />
                              <span aria-hidden="true">·</span>
                              <StatusText status={office.availabilityStatus} />
                            </div>
                            <h3 className="text-sm font-semibold text-slate-900 truncate">{office.title}</h3>
                            <div className="text-xs font-mono tabular-nums text-slate-600 mt-1">
                              ${office.monthlyRent.toLocaleString()}/mo · {office.areaSqFt.toLocaleString()} sq ft ·{' '}
                              {office.capacity} seats
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingOffice(office);
                              setFormModalOpen(true);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-md hover:bg-slate-100"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteOffice(office)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-rose-700 border border-rose-200 rounded-md hover:bg-rose-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
                        <input
                          type="text"
                          maxLength={BLUEPRINT_LIMITS.approvalNotesMax}
                          value={reviewNotes[office.id] ?? office.approvalNotes ?? ''}
                          onChange={(e) =>
                            setReviewNotes((prev) => ({ ...prev, [office.id]: e.target.value }))
                          }
                          placeholder="Approval note or revision feedback for landlord..."
                          className="flex-1 px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
                        />
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => void handleModerateOffice(office, 'approved')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-emerald-700 rounded-md hover:bg-emerald-800"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleModerateOffice(office, 'changes_requested')}
                            className="px-3 py-1.5 text-xs font-medium text-amber-800 border border-amber-200 rounded-md hover:bg-amber-50"
                          >
                            Request Changes
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleModerateOffice(office, 'rejected')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-rose-700 border border-rose-200 rounded-md hover:bg-rose-50"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Reject
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === 'inquiries' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200">
                <h2 className="text-base font-semibold text-slate-900">
                  Platform Rental Inquiries & Bookings
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Oversee all corporate leasing requests and mediate booking status updates.
                </p>
              </div>
              {inquiries.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  No rental inquiries have been submitted on the platform yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {inquiries.map((inq) => (
                    <div key={inq.id} className="p-5 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 text-xs text-slate-500">
                            <span>{inq.officeTitle}</span>
                            <span aria-hidden="true">·</span>
                            <StatusText status={inq.status} />
                          </div>
                          <div className="text-sm font-semibold text-slate-900 mt-0.5">
                            {inq.companyName} ({inq.contactName} · {inq.contactEmail})
                          </div>
                          <div className="text-xs font-mono tabular-nums text-slate-500 mt-0.5">
                            {inq.teamSize} seats · {inq.leaseMonths} mo · ${inq.monthlyRentSnapshot.toLocaleString()}/mo · Move-in {inq.moveInDate}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <select
                            value={inq.status}
                            onChange={(e) =>
                              void handleAdminInquiryStatus(inq, e.target.value as InquiryStatus)
                            }
                            aria-label={`Status for inquiry ${inq.id}`}
                            className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg"
                          >
                            <option value="submitted">Submitted</option>
                            <option value="under_review">Under Review</option>
                            <option value="tour_scheduled">Tour Scheduled</option>
                            <option value="approved">Approved</option>
                            <option value="declined">Declined</option>
                            <option value="withdrawn">Withdrawn</option>
                          </select>
                        </div>
                      </div>
                      <p className="text-xs text-slate-600">{inq.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'documents' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Document Verification Queue
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Verify corporate onboarding paperwork and landlord property compliance certificates.
                  </p>
                </div>
                <select
                  value={docFilter}
                  onChange={(e) => setDocFilter(e.target.value)}
                  className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg"
                >
                  <option value="all">All Documents</option>
                  <option value="pending">Pending Verification</option>
                  <option value="verified">Verified</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>

              {filteredDocs.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  No documents match this verification filter.
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {filteredDocs.map((docItem) => (
                    <div key={docItem.id} className="p-5 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span>{docItem.organizationName}</span>
                            <span aria-hidden="true">·</span>
                            <span>{docItem.ownerRole}</span>
                            <span aria-hidden="true">·</span>
                            <span>{docItem.category}</span>
                            <span aria-hidden="true">·</span>
                            <StatusText status={docItem.status} />
                          </div>
                          <div className="text-sm font-semibold text-slate-900 mt-0.5">{docItem.title}</div>
                          <div className="text-xs font-mono tabular-nums text-slate-500 mt-0.5">
                            {docItem.fileName} · {formatFileSize(docItem.fileSizeBytes)} · SHA-256:{' '}
                            {docItem.checksum.slice(0, 14)}...
                            {docItem.propertyTitle ? ` · Property: ${docItem.propertyTitle}` : ''}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => void handleDeleteDoc(docItem)}
                          className="self-start px-2.5 py-1.5 text-xs font-medium text-rose-700 border border-rose-200 rounded-md hover:bg-rose-50"
                        >
                          Remove
                        </button>
                      </div>

                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                        <input
                          type="text"
                          maxLength={BLUEPRINT_LIMITS.reviewNotesMax}
                          value={reviewNotes[docItem.id] ?? docItem.reviewNotes ?? ''}
                          onChange={(e) =>
                            setReviewNotes((prev) => ({ ...prev, [docItem.id]: e.target.value }))
                          }
                          placeholder="Compliance verification note..."
                          className="flex-1 px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
                        />
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => void handleReviewDoc(docItem, 'verified')}
                            className="px-3 py-1.5 text-xs font-medium text-white bg-emerald-700 rounded-md hover:bg-emerald-800"
                          >
                            Verify Document
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleReviewDoc(docItem, 'rejected')}
                            className="px-3 py-1.5 text-xs font-medium text-rose-700 border border-rose-200 rounded-md hover:bg-rose-50"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'users' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Corporate Users & Landlords Directory
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Control account roles, verification standing, and active/suspended access.
                  </p>
                </div>
                <select
                  value={userFilter}
                  onChange={(e) => setUserFilter(e.target.value)}
                  className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg"
                >
                  <option value="all">All Roles</option>
                  <option value="corporate">Corporate Tenants</option>
                  <option value="landlord">Commercial Landlords</option>
                  <option value="admin">Administrators</option>
                </select>
              </div>

              {filteredUsers.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  No registered user accounts match this role filter.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                        <th className="py-3 px-6">Organization / Contact</th>
                        <th className="py-3 px-4">Role</th>
                        <th className="py-3 px-4">Account Status</th>
                        <th className="py-3 px-4">Verification</th>
                        <th className="py-3 px-6 text-right">Controls</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-sm">
                      {filteredUsers.map((u) => (
                        <tr key={u.uid} className="hover:bg-slate-50/50">
                          <td className="py-3.5 px-6">
                            <div className="font-medium text-slate-900">{u.companyName}</div>
                            <div className="text-xs text-slate-500">{u.displayName}</div>
                          </td>
                          <td className="py-3.5 px-4">
                            <select
                              value={u.role}
                              disabled={u.uid === firebaseUser.uid}
                              onChange={(e) =>
                                void adminUpdateUser({
                                  adminId: firebaseUser.uid,
                                  adminName,
                                  targetUser: u,
                                  updates: { role: e.target.value as UserRole },
                                })
                              }
                              className="px-2.5 py-1 text-xs bg-white border border-slate-200 rounded-md disabled:opacity-60"
                            >
                              <option value="corporate">Corporate</option>
                              <option value="landlord">Landlord</option>
                              <option value="admin">Admin</option>
                            </select>
                          </td>
                          <td className="py-3.5 px-4">
                            <StatusText status={u.accountStatus} />
                          </td>
                          <td className="py-3.5 px-4 text-xs">
                            {u.isVerified ? (
                              <span className="text-emerald-700 font-medium">Verified</span>
                            ) : (
                              <span className="text-slate-500">Unverified</span>
                            )}
                          </td>
                          <td className="py-3.5 px-6 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  void adminUpdateUser({
                                    adminId: firebaseUser.uid,
                                    adminName,
                                    targetUser: u,
                                    updates: { isVerified: !u.isVerified },
                                  })
                                }
                                className="px-2.5 py-1 text-xs font-medium text-slate-700 border border-slate-200 rounded-md hover:bg-slate-100"
                              >
                                {u.isVerified ? 'Unverify' : 'Verify'}
                              </button>
                              {u.uid !== firebaseUser.uid && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void adminUpdateUser({
                                      adminId: firebaseUser.uid,
                                      adminName,
                                      targetUser: u,
                                      updates: {
                                        accountStatus:
                                          u.accountStatus === 'active' ? 'suspended' : 'active',
                                      },
                                    })
                                  }
                                  className={`px-2.5 py-1 text-xs font-medium rounded-md border ${
                                    u.accountStatus === 'active'
                                      ? 'text-rose-700 border-rose-200 hover:bg-rose-50'
                                      : 'text-emerald-700 border-emerald-200 hover:bg-emerald-50'
                                  }`}
                                >
                                  {u.accountStatus === 'active' ? 'Suspend' : 'Activate'}
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'activity' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200">
                <h2 className="text-base font-semibold text-slate-900">Platform Activity Audit Log</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Chronological record of user registrations, property moderation, inquiries, and compliance checks.
                </p>
              </div>
              {activityLogs.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">No activity recorded yet.</div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {activityLogs.map((log) => (
                    <div key={log.id} className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="text-sm text-slate-900">{log.summary}</div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {log.actorName} ({log.actorRole}) · {log.actionType}
                        </div>
                      </div>
                      <div className="text-xs font-mono tabular-nums text-slate-400 shrink-0">
                        {log.createdAt ? log.createdAt.toLocaleString() : 'Just now'}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {formModalOpen && (
        <OfficeFormModal
          initialOffice={editingOffice}
          defaultCompanyName={profile?.companyName || 'Meridian Institutional Holdings'}
          isAdminMode={true}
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
