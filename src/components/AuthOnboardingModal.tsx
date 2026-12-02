import React, { useState } from 'react';
import { Building2, Briefcase, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BLUEPRINT_LIMITS } from '../types/marketplace';

interface AuthOnboardingModalProps {
  defaultRole?: 'corporate' | 'landlord';
  onClose?: () => void;
  forceOpen?: boolean;
}

export function AuthOnboardingModal({
  defaultRole = 'corporate',
  onClose,
  forceOpen = false,
}: AuthOnboardingModalProps) {
  const { firebaseUser, needsOnboarding, profileLoading, authError, completeRegistration, signOutUser } =
    useAuth();

  const [role, setRole] = useState<'corporate' | 'landlord'>(defaultRole);
  const [displayName, setDisplayName] = useState(firebaseUser?.displayName || '');
  const [companyName, setCompanyName] = useState('');
  const [phone, setPhone] = useState('');
  const [businessAddress, setBusinessAddress] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  if (!needsOnboarding && !forceOpen) return null;
  if (!firebaseUser) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (displayName.trim().length < BLUEPRINT_LIMITS.displayNameMin) {
      setFormError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (companyName.trim().length < BLUEPRINT_LIMITS.companyNameMin) {
      setFormError('Please enter your organization or portfolio name.');
      return;
    }

    await completeRegistration({
      role,
      displayName: displayName.trim(),
      companyName: companyName.trim(),
      phone: phone.trim(),
      businessAddress: businessAddress.trim(),
      registrationNumber: registrationNumber.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl max-w-xl w-full p-6 sm:p-8 shadow-xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-medium text-slate-500 mb-1">
              Workspace Registration · {firebaseUser.email}
            </p>
            <h2 id="onboarding-title" className="text-xl font-semibold text-slate-900">
              Complete Your Account Profile
            </h2>
          </div>
          {onClose && !needsOnboarding && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-700 rounded-lg"
              aria-label="Close registration modal"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <span className="block text-xs font-medium text-slate-700 mb-2">Account Type</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRole('corporate')}
                className={`flex items-start gap-3 p-4 rounded-lg border text-left transition-colors ${
                  role === 'corporate'
                    ? 'border-slate-900 bg-slate-50'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <Briefcase className="w-5 h-5 text-slate-900 mt-0.5 shrink-0" />
                <div>
                  <div className="text-sm font-semibold text-slate-900">Corporate Tenant</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Search offices, submit lease inquiries, and upload company compliance files.
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setRole('landlord')}
                className={`flex items-start gap-3 p-4 rounded-lg border text-left transition-colors ${
                  role === 'landlord'
                    ? 'border-slate-900 bg-slate-50'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <Building2 className="w-5 h-5 text-slate-900 mt-0.5 shrink-0" />
                <div>
                  <div className="text-sm font-semibold text-slate-900">Commercial Landlord</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    List office floors, manage availability, and review corporate lease requests.
                  </div>
                </div>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-displayName" className="block text-xs font-medium text-slate-700 mb-1.5">
                Full Name
              </label>
              <input
                id="reg-displayName"
                type="text"
                required
                maxLength={BLUEPRINT_LIMITS.displayNameMax}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Elena Vance"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div>
              <label htmlFor="reg-companyName" className="block text-xs font-medium text-slate-700 mb-1.5">
                {role === 'corporate' ? 'Company Name' : 'Landlord / Asset Group'}
              </label>
              <input
                id="reg-companyName"
                type="text"
                required
                maxLength={BLUEPRINT_LIMITS.companyNameMax}
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder={role === 'corporate' ? 'Northstar Robotics Inc.' : 'Sterling Commercial Trust'}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-phone" className="block text-xs font-medium text-slate-700 mb-1.5">
                Business Phone
              </label>
              <input
                id="reg-phone"
                type="tel"
                maxLength={BLUEPRINT_LIMITS.phoneMax}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 (212) 555-0148"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div>
              <label htmlFor="reg-number" className="block text-xs font-medium text-slate-700 mb-1.5">
                {role === 'corporate' ? 'Corporate Reg / EIN (Optional)' : 'Broker / Asset Reg ID (Optional)'}
              </label>
              <input
                id="reg-number"
                type="text"
                maxLength={BLUEPRINT_LIMITS.registrationNumberMax}
                value={registrationNumber}
                onChange={(e) => setRegistrationNumber(e.target.value)}
                placeholder="REG-882410"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg-address" className="block text-xs font-medium text-slate-700 mb-1.5">
              Headquarters Address (Optional)
            </label>
            <input
              id="reg-address"
              type="text"
              maxLength={BLUEPRINT_LIMITS.businessAddressMax}
              value={businessAddress}
              onChange={(e) => setBusinessAddress(e.target.value)}
              placeholder="350 Fifth Avenue, New York, NY"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          {(formError || authError) && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {formError || authError}
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="text-xs font-medium text-slate-500 hover:text-slate-900"
            >
              Sign out & switch account
            </button>
            <button
              type="submit"
              disabled={profileLoading}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <ShieldCheck className="w-4 h-4" />
              {profileLoading ? 'Creating Account...' : 'Create Workspace Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
