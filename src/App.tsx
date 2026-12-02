import React, { useEffect, useState } from 'react';
import { LogOut, Menu, X } from 'lucide-react';
import { AdminPanel } from './components/AdminPanel';
import { AuthOnboardingModal } from './components/AuthOnboardingModal';
import { CorporatePanel } from './components/CorporatePanel';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandlordPanel } from './components/LandlordPanel';
import { MarketplaceView } from './components/MarketplaceView';
import { OfficeDetailModal } from './components/OfficeDetailModal';
import { AuthProvider, useAuth } from './context/AuthContext';
import {
  fetchApprovedOfficesOnce,
  subscribeActivityLogs,
  subscribeAllDocumentsAdmin,
  subscribeAllInquiriesAdmin,
  subscribeAllOfficesAdmin,
  subscribeAllUsers,
  subscribeApprovedOffices,
  subscribeCorporateInquiries,
  subscribeLandlordInquiries,
  subscribeLandlordOffices,
  subscribeOwnerDocuments,
} from './services/marketplaceService';
import type {
  ActivePanel,
  ActivityLog,
  ComplianceDocument,
  OfficeListing,
  RentalInquiry,
  UserProfile,
} from './types/marketplace';

function AppShell() {
  const { firebaseUser, profile, isAdmin, authReady, authError, clearAuthError, signInWithGoogle, signOutUser } =
    useAuth();

  const [activePanel, setActivePanel] = useState<ActivePanel>('marketplace');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedOffice, setSelectedOffice] = useState<OfficeListing | null>(null);

  const [approvedOffices, setApprovedOffices] = useState<OfficeListing[]>([]);
  const [officesLoading, setOfficesLoading] = useState(true);

  const [corporateInquiries, setCorporateInquiries] = useState<RentalInquiry[]>([]);
  const [ownerDocuments, setOwnerDocuments] = useState<ComplianceDocument[]>([]);

  const [landlordOffices, setLandlordOffices] = useState<OfficeListing[]>([]);
  const [landlordInquiries, setLandlordInquiries] = useState<RentalInquiry[]>([]);

  const [adminOffices, setAdminOffices] = useState<OfficeListing[]>([]);
  const [adminInquiries, setAdminInquiries] = useState<RentalInquiry[]>([]);
  const [adminDocuments, setAdminDocuments] = useState<ComplianceDocument[]>([]);
  const [adminUsers, setAdminUsers] = useState<UserProfile[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);

  // Public / Approved Marketplace Offices
  useEffect(() => {
    if (!authReady) return;

    if (!firebaseUser) {
      setOfficesLoading(true);
      void fetchApprovedOfficesOnce()
        .then((rows) => setApprovedOffices(rows))
        .catch(() => setApprovedOffices([]))
        .finally(() => setOfficesLoading(false));
      return;
    }

    setOfficesLoading(true);
    const unsub = subscribeApprovedOffices(
      (rows) => {
        setApprovedOffices(rows);
        setOfficesLoading(false);
      },
      () => setOfficesLoading(false)
    );
    return () => unsub();
  }, [authReady, firebaseUser]);

  // Corporate & Owner Documents Subscriptions
  useEffect(() => {
    if (!authReady || !firebaseUser) {
      setCorporateInquiries([]);
      setOwnerDocuments([]);
      return;
    }

    const unsubInquiries = subscribeCorporateInquiries(firebaseUser.uid, setCorporateInquiries);
    const unsubDocs = subscribeOwnerDocuments(firebaseUser.uid, setOwnerDocuments);

    return () => {
      unsubInquiries();
      unsubDocs();
    };
  }, [authReady, firebaseUser]);

  // Landlord Subscriptions
  useEffect(() => {
    if (!authReady || !firebaseUser || (profile?.role !== 'landlord' && !isAdmin)) {
      setLandlordOffices([]);
      setLandlordInquiries([]);
      return;
    }

    const unsubOffices = subscribeLandlordOffices(firebaseUser.uid, setLandlordOffices);
    const unsubInquiries = subscribeLandlordInquiries(firebaseUser.uid, setLandlordInquiries);

    return () => {
      unsubOffices();
      unsubInquiries();
    };
  }, [authReady, firebaseUser, profile?.role, isAdmin]);

  // Admin Subscriptions
  useEffect(() => {
    if (!authReady || !firebaseUser || !isAdmin) {
      setAdminOffices([]);
      setAdminInquiries([]);
      setAdminDocuments([]);
      setAdminUsers([]);
      setActivityLogs([]);
      return;
    }

    const u1 = subscribeAllOfficesAdmin(setAdminOffices);
    const u2 = subscribeAllInquiriesAdmin(setAdminInquiries);
    const u3 = subscribeAllDocumentsAdmin(setAdminDocuments);
    const u4 = subscribeAllUsers(setAdminUsers);
    const u5 = subscribeActivityLogs(setActivityLogs);

    return () => {
      u1();
      u2();
      u3();
      u4();
      u5();
    };
  }, [authReady, firebaseUser, isAdmin]);

  const navigateToPanel = (panel: ActivePanel) => {
    setActivePanel(panel);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navItems: Array<{ id: ActivePanel; label: string }> = [
    { id: 'marketplace', label: 'Marketplace' },
    { id: 'corporate', label: 'Corporate Panel' },
    { id: 'landlord', label: 'Landlord Panel' },
    { id: 'admin', label: 'Admin Console' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Three-Zone Top Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigateToPanel('marketplace')}
            className="text-lg font-display font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 text-left"
          >
            Meridian Commercial
          </button>

          {/* Zone 2: 4 Single-line Text Navigation Links */}
          <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
            {navItems.map((item) => {
              const active = activePanel === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateToPanel(item.id)}
                  className={`py-1 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                    active
                      ? 'text-slate-900 border-slate-900'
                      : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            {firebaseUser ? (
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="hidden sm:inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <span className="max-w-[140px] truncate">
                  {profile?.displayName || firebaseUser.displayName || 'Account'}
                </span>
                <LogOut className="w-3.5 h-3.5 text-slate-500" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="hidden sm:inline-flex items-center px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                Sign In with Google
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-2 text-slate-700 hover:bg-slate-100 rounded-lg"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateToPanel(item.id)}
                className={`block w-full text-left px-3 py-2 text-sm font-medium rounded-lg ${
                  activePanel === item.id ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {item.label}
              </button>
            ))}
            <div className="pt-2 border-t border-slate-200">
              {firebaseUser ? (
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="w-full text-left px-3 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50 rounded-lg"
                >
                  Sign Out ({profile?.displayName || firebaseUser.email})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  className="w-full px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg"
                >
                  Sign In with Google
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Global Auth Error Alert */}
      {authError && (
        <div className="bg-rose-50 border-b border-rose-200 px-4 py-2.5 text-xs text-rose-800 flex items-center justify-between max-w-full">
          <span>{authError}</span>
          <button
            type="button"
            onClick={clearAuthError}
            className="text-rose-900 font-medium underline ml-4"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Account Suspension Notice */}
      {profile?.accountStatus === 'suspended' && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-xs text-amber-900 text-center">
          Your workspace account is currently suspended by platform administration. Write operations are
          disabled.
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">
        {activePanel === 'marketplace' && (
          <MarketplaceView
            offices={approvedOffices}
            loading={officesLoading}
            onSelectOffice={setSelectedOffice}
            onNavigatePanel={navigateToPanel}
          />
        )}

        {activePanel === 'corporate' && (
          <CorporatePanel
            inquiries={corporateInquiries}
            documents={ownerDocuments}
            onBrowseMarketplace={() => navigateToPanel('marketplace')}
          />
        )}

        {activePanel === 'landlord' && (
          <LandlordPanel
            offices={landlordOffices}
            inquiries={landlordInquiries}
            documents={ownerDocuments}
          />
        )}

        {activePanel === 'admin' && (
          <AdminPanel
            offices={adminOffices}
            inquiries={adminInquiries}
            documents={adminDocuments}
            users={adminUsers}
            activityLogs={activityLogs}
          />
        )}
      </main>

      {/* Quiet Corporate Footer */}
      <footer className="bg-white border-t border-slate-200 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div>Meridian Commercial · Corporate Office Leasing Marketplace</div>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => navigateToPanel('marketplace')}
              className="hover:text-slate-900"
            >
              Marketplace
            </button>
            <button
              type="button"
              onClick={() => navigateToPanel('corporate')}
              className="hover:text-slate-900"
            >
              Corporate Portal
            </button>
            <button
              type="button"
              onClick={() => navigateToPanel('landlord')}
              className="hover:text-slate-900"
            >
              Landlord Portal
            </button>
            <button
              type="button"
              onClick={() => navigateToPanel('admin')}
              className="hover:text-slate-900"
            >
              Admin Console
            </button>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <AuthOnboardingModal
        defaultRole={activePanel === 'landlord' ? 'landlord' : 'corporate'}
      />

      {selectedOffice && (
        <OfficeDetailModal
          office={selectedOffice}
          onClose={() => setSelectedOffice(null)}
          onInquirySubmitted={() => {
            setSelectedOffice(null);
            navigateToPanel('corporate');
          }}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
