import React, { useState } from 'react';
import {
  Building2,
  Calendar,
  Check,
  MapPin,
  Maximize2,
  Send,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { createRentalInquiry } from '../services/marketplaceService';
import { BLUEPRINT_LIMITS, type OfficeListing } from '../types/marketplace';
import { ResilientImage } from './ResilientImage';
import { StatusText } from './StatusText';

interface OfficeDetailModalProps {
  office: OfficeListing;
  onClose: () => void;
  onInquirySubmitted?: () => void;
}

export function OfficeDetailModal({
  office,
  onClose,
  onInquirySubmitted,
}: OfficeDetailModalProps) {
  const { firebaseUser, profile, privateInfo, signInWithGoogle } = useAuth();
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  const [companyName, setCompanyName] = useState(profile?.companyName || '');
  const [contactName, setContactName] = useState(profile?.displayName || firebaseUser?.displayName || '');
  const [contactEmail, setContactEmail] = useState(privateInfo?.email || firebaseUser?.email || '');
  const [teamSize, setTeamSize] = useState(Math.min(office.capacity, 25));
  const [moveInDate, setMoveInDate] = useState('2027-01-15');
  const [leaseMonths, setLeaseMonths] = useState(office.minLeaseMonths);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const images = office.imageUrls.length > 0 ? office.imageUrls : [''];
  const annualRatePerSqFt = Math.round((office.monthlyRent * 12) / Math.max(1, office.areaSqFt));

  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      await signInWithGoogle();
      return;
    }

    setSubmitError(null);
    if (companyName.trim().length < 2) {
      setSubmitError('Please provide your company name.');
      return;
    }
    if (message.trim().length < BLUEPRINT_LIMITS.inquiryMessageMin) {
      setSubmitError('Please include brief space requirements (at least 5 characters).');
      return;
    }

    setSubmitting(true);
    try {
      await createRentalInquiry({
        office,
        corporateUserId: firebaseUser.uid,
        actorRole: profile?.role || 'corporate',
        companyName: companyName.trim(),
        contactName: contactName.trim() || firebaseUser.displayName || 'Corporate Applicant',
        contactEmail: contactEmail.trim() || firebaseUser.email || '',
        teamSize,
        moveInDate,
        leaseMonths: Math.max(office.minLeaseMonths, leaseMonths),
        message: message.trim(),
      });
      setSubmitted(true);
      onInquirySubmitted?.();
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Unable to submit rental inquiry. Ensure your account is registered and active.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="office-detail-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl max-w-5xl w-full max-h-[92vh] overflow-y-auto shadow-2xl">
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>{office.city}</span>
              <span aria-hidden="true">·</span>
              <span>{office.district}</span>
              <span aria-hidden="true">·</span>
              <span>{office.buildingClass}</span>
              <span aria-hidden="true">·</span>
              <StatusText status={office.availabilityStatus} />
            </div>
            <h2 id="office-detail-title" className="text-lg font-semibold text-slate-900 truncate mt-0.5">
              {office.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors shrink-0"
            aria-label="Close office details"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Gallery, Specifications & Amenities */}
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-3">
              <div className="aspect-[16/10] w-full rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                <ResilientImage
                  src={images[activeImageIdx]}
                  alt={`${office.title} view ${activeImageIdx + 1}`}
                  fallbackLabel={office.title}
                  className="w-full h-full object-cover"
                />
              </div>
              {images.length > 1 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {images.map((imgUrl, idx) => (
                    <button
                      key={`${imgUrl}-${idx}`}
                      type="button"
                      onClick={() => setActiveImageIdx(idx)}
                      className={`w-20 h-14 rounded-md overflow-hidden border transition-all shrink-0 ${
                        activeImageIdx === idx
                          ? 'border-slate-900 ring-2 ring-slate-900/20'
                          : 'border-slate-200 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <ResilientImage
                        src={imgUrl}
                        alt={`Thumbnail ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Quantitative Specs Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-slate-200">
              <div>
                <div className="text-xs text-slate-500">Monthly Lease</div>
                <div className="text-lg font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                  ${office.monthlyRent.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Floor Plate</div>
                <div className="text-lg font-semibold font-mono tabular-nums text-slate-900 mt-0.5 flex items-center gap-1.5">
                  <Maximize2 className="w-4 h-4 text-slate-400" />
                  {office.areaSqFt.toLocaleString()} sq ft
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Workstations</div>
                <div className="text-lg font-semibold font-mono tabular-nums text-slate-900 mt-0.5 flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-slate-400" />
                  {office.capacity}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Effective Rate</div>
                <div className="text-lg font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                  ${annualRatePerSqFt}/sf/yr
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-slate-900 mb-2">Architectural Overview</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{office.description}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="space-y-1">
                <div className="text-xs text-slate-500 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" />
                  Building Address
                </div>
                <div className="text-sm font-medium text-slate-900">{office.address}</div>
              </div>
              <div className="space-y-1">
                <div className="text-xs text-slate-500 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5" />
                  Institutional Landlord
                </div>
                <div className="text-sm font-medium text-slate-900">{office.landlordCompany}</div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-slate-900 mb-3">Building & Suite Amenities</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {office.amenities.map((amenity) => (
                  <div
                    key={amenity}
                    className="flex items-center gap-2 text-sm text-slate-700 py-1.5 border-b border-slate-100"
                  >
                    <Check className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span>{amenity}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Corporate Inquiry Form */}
          <div className="lg:col-span-5">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 sticky top-24">
              <div className="flex items-center justify-between mb-1">
                <h3 className="text-base font-semibold text-slate-900">Submit Rental Inquiry</h3>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  Min {office.minLeaseMonths} mo
                </span>
              </div>
              <p className="text-xs text-slate-600 mb-5">
                Request a private executive tour, floor plan pack, or lease term sheet directly from{' '}
                {office.landlordCompany}.
              </p>

              {submitted ? (
                <div className="bg-white border border-emerald-200 rounded-lg p-5 space-y-3">
                  <div className="text-sm font-semibold text-emerald-800">
                    Rental Inquiry Submitted
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Your inquiry for <span className="font-medium text-slate-900">{office.title}</span> has
                    been recorded. Track real-time landlord responses in the Corporate Panel.
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full py-2 px-4 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors"
                  >
                    Done
                  </button>
                </div>
              ) : !firebaseUser ? (
                <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Sign in with your corporate Google account to submit a verified leasing inquiry and track
                    application milestones.
                  </p>
                  <button
                    type="button"
                    onClick={() => void signInWithGoogle()}
                    className="w-full py-2.5 px-4 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors"
                  >
                    Sign In with Google to Inquire
                  </button>
                </div>
              ) : (
                <form onSubmit={handleInquirySubmit} className="space-y-4">
                  <div>
                    <label htmlFor="inq-company" className="block text-xs font-medium text-slate-700 mb-1">
                      Company Name
                    </label>
                    <input
                      id="inq-company"
                      type="text"
                      required
                      maxLength={BLUEPRINT_LIMITS.companyNameMax}
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Acme Global Holdings"
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="inq-contact" className="block text-xs font-medium text-slate-700 mb-1">
                        Primary Contact
                      </label>
                      <input
                        id="inq-contact"
                        type="text"
                        required
                        maxLength={BLUEPRINT_LIMITS.displayNameMax}
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                      />
                    </div>
                    <div>
                      <label htmlFor="inq-email" className="block text-xs font-medium text-slate-700 mb-1">
                        Corporate Email
                      </label>
                      <input
                        id="inq-email"
                        type="email"
                        required
                        maxLength={BLUEPRINT_LIMITS.emailMax}
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label htmlFor="inq-team" className="block text-xs font-medium text-slate-700 mb-1">
                        Headcount
                      </label>
                      <input
                        id="inq-team"
                        type="number"
                        min={1}
                        max={50000}
                        required
                        value={teamSize}
                        onChange={(e) => setTeamSize(Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                      />
                    </div>
                    <div>
                      <label htmlFor="inq-term" className="block text-xs font-medium text-slate-700 mb-1">
                        Term (Mo)
                      </label>
                      <input
                        id="inq-term"
                        type="number"
                        min={office.minLeaseMonths}
                        max={240}
                        required
                        value={leaseMonths}
                        onChange={(e) => setLeaseMonths(Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                      />
                    </div>
                    <div>
                      <label htmlFor="inq-date" className="block text-xs font-medium text-slate-700 mb-1">
                        Target Move-In
                      </label>
                      <div className="relative">
                        <input
                          id="inq-date"
                          type="date"
                          required
                          value={moveInDate}
                          onChange={(e) => setMoveInDate(e.target.value)}
                          className="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="inq-message" className="block text-xs font-medium text-slate-700 mb-1">
                      Workspace Requirements & Tour Window
                    </label>
                    <textarea
                      id="inq-message"
                      rows={3}
                      required
                      maxLength={BLUEPRINT_LIMITS.inquiryMessageMax}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Describe IT/security requirements, executive build-out preferences, and preferred tour dates..."
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 resize-none"
                    />
                  </div>

                  {submitError && (
                    <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
                      {submitError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting || office.availabilityStatus === 'leased'}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors"
                  >
                    <Send className="w-4 h-4" />
                    {office.availabilityStatus === 'leased'
                      ? 'Currently Leased'
                      : submitting
                        ? 'Submitting Inquiry...'
                        : 'Submit Leasing Inquiry'}
                  </button>

                  <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      Response within 24h
                    </span>
                    <span className="font-mono tabular-nums">
                      Est. Total: ${(office.monthlyRent * Math.max(1, leaseMonths)).toLocaleString()}
                    </span>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
