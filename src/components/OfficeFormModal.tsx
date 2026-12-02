import React, { useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import {
  ARCHITECTURAL_IMAGE_PRESETS,
  type AvailabilityStatus,
  BLUEPRINT_LIMITS,
  type BuildingClass,
  type OfficeListing,
  STANDARD_AMENITIES,
} from '../types/marketplace';
import { type OfficeFormInput } from '../services/marketplaceService';
import { ResilientImage } from './ResilientImage';

interface OfficeFormModalProps {
  initialOffice?: OfficeListing | null;
  defaultCompanyName: string;
  isAdminMode?: boolean;
  onClose: () => void;
  onSave: (input: OfficeFormInput) => Promise<void>;
}

export function OfficeFormModal({
  initialOffice,
  defaultCompanyName,
  isAdminMode = false,
  onClose,
  onSave,
}: OfficeFormModalProps) {
  const [landlordCompany, setLandlordCompany] = useState(
    initialOffice?.landlordCompany || defaultCompanyName
  );
  const [title, setTitle] = useState(initialOffice?.title || '');
  const [city, setCity] = useState(initialOffice?.city || '');
  const [district, setDistrict] = useState(initialOffice?.district || '');
  const [address, setAddress] = useState(initialOffice?.address || '');
  const [buildingClass, setBuildingClass] = useState<BuildingClass>(
    initialOffice?.buildingClass || 'Class A'
  );
  const [areaSqFt, setAreaSqFt] = useState(initialOffice?.areaSqFt || 5000);
  const [capacity, setCapacity] = useState(initialOffice?.capacity || 36);
  const [monthlyRent, setMonthlyRent] = useState(initialOffice?.monthlyRent || 22000);
  const [minLeaseMonths, setMinLeaseMonths] = useState(initialOffice?.minLeaseMonths || 24);
  const [availabilityStatus, setAvailabilityStatus] = useState<AvailabilityStatus>(
    initialOffice?.availabilityStatus || 'available'
  );
  const [description, setDescription] = useState(initialOffice?.description || '');
  const [amenities, setAmenities] = useState<string[]>(
    initialOffice?.amenities || ['10 Gbps Dual Fiber', '24/7 Biometric Access']
  );
  const [imageUrls, setImageUrls] = useState<string[]>(
    initialOffice?.imageUrls || [ARCHITECTURAL_IMAGE_PRESETS[0].url]
  );
  const [customImageUrl, setCustomImageUrl] = useState('');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleAmenity = (amenity: string) => {
    setAmenities((prev) => {
      if (prev.includes(amenity)) {
        return prev.length > 1 ? prev.filter((a) => a !== amenity) : prev;
      }
      if (prev.length >= BLUEPRINT_LIMITS.amenitiesMax) return prev;
      return [...prev, amenity];
    });
  };

  const togglePresetImage = (url: string) => {
    setImageUrls((prev) => {
      if (prev.includes(url)) {
        return prev.length > 1 ? prev.filter((u) => u !== url) : prev;
      }
      if (prev.length >= BLUEPRINT_LIMITS.imageUrlsMax) return prev;
      return [...prev, url];
    });
  };

  const addCustomImageUrl = () => {
    const trimmed = customImageUrl.trim();
    if (!trimmed) return;
    if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://') && !trimmed.startsWith('/')) {
      setError('Image URL must start with https:// or /');
      return;
    }
    if (imageUrls.length >= BLUEPRINT_LIMITS.imageUrlsMax) {
      setError(`Maximum ${BLUEPRINT_LIMITS.imageUrlsMax} images allowed.`);
      return;
    }
    if (!imageUrls.includes(trimmed)) {
      setImageUrls((prev) => [...prev, trimmed.slice(0, BLUEPRINT_LIMITS.imageUrlItemMax)]);
    }
    setCustomImageUrl('');
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (title.trim().length < BLUEPRINT_LIMITS.officeTitleMin) {
      setError('Office title must be at least 3 characters.');
      return;
    }
    if (address.trim().length < BLUEPRINT_LIMITS.addressMin) {
      setError('Building street address must be at least 5 characters.');
      return;
    }
    if (description.trim().length < BLUEPRINT_LIMITS.descriptionMin) {
      setError('Description must be at least 10 characters.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        landlordCompany: landlordCompany.trim() || defaultCompanyName,
        title: title.trim(),
        city: city.trim(),
        district: district.trim(),
        address: address.trim(),
        buildingClass,
        areaSqFt,
        capacity,
        monthlyRent,
        minLeaseMonths,
        description: description.trim(),
        amenities,
        imageUrls,
        availabilityStatus,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save office listing.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="office-form-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl max-w-3xl w-full max-h-[92vh] overflow-y-auto shadow-2xl">
        <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
          <div>
            <h2 id="office-form-title" className="text-lg font-semibold text-slate-900">
              {initialOffice ? 'Edit Office Listing' : 'Publish New Office Space'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isAdminMode
                ? 'Administrator listings are published immediately to the marketplace.'
                : 'Submissions are routed to platform administrators for approval.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-800 rounded-lg"
            aria-label="Close listing form"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="off-title" className="block text-xs font-medium text-slate-700 mb-1">
                Listing Title
              </label>
              <input
                id="off-title"
                type="text"
                required
                maxLength={BLUEPRINT_LIMITS.officeTitleMax}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="One Madison Tower — 28th Floor Executive Wing"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div>
              <label htmlFor="off-company" className="block text-xs font-medium text-slate-700 mb-1">
                Landlord / Property Group
              </label>
              <input
                id="off-company"
                type="text"
                required
                maxLength={BLUEPRINT_LIMITS.companyNameMax}
                value={landlordCompany}
                onChange={(e) => setLandlordCompany(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div>
              <label htmlFor="off-class" className="block text-xs font-medium text-slate-700 mb-1">
                Building Classification
              </label>
              <select
                id="off-class"
                value={buildingClass}
                onChange={(e) => setBuildingClass(e.target.value as BuildingClass)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                <option value="Class A+">Class A+</option>
                <option value="Class A">Class A</option>
                <option value="Class B+">Class B+</option>
                <option value="Campus">Campus</option>
              </select>
            </div>

            <div>
              <label htmlFor="off-city" className="block text-xs font-medium text-slate-700 mb-1">
                City
              </label>
              <input
                id="off-city"
                type="text"
                required
                maxLength={BLUEPRINT_LIMITS.cityMax}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="New York"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div>
              <label htmlFor="off-district" className="block text-xs font-medium text-slate-700 mb-1">
                Business District
              </label>
              <input
                id="off-district"
                type="text"
                required
                maxLength={BLUEPRINT_LIMITS.districtMax}
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="Midtown South"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="off-address" className="block text-xs font-medium text-slate-700 mb-1">
                Full Commercial Address
              </label>
              <input
                id="off-address"
                type="text"
                required
                maxLength={BLUEPRINT_LIMITS.addressMax}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="23 East 23rd Street, Floor 28, New York, NY 10010"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div>
              <label htmlFor="off-sqft" className="block text-xs font-medium text-slate-700 mb-1">
                Area (sq ft)
              </label>
              <input
                id="off-sqft"
                type="number"
                min={100}
                max={1000000}
                required
                value={areaSqFt}
                onChange={(e) => setAreaSqFt(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <div>
              <label htmlFor="off-cap" className="block text-xs font-medium text-slate-700 mb-1">
                Capacity
              </label>
              <input
                id="off-cap"
                type="number"
                min={1}
                max={50000}
                required
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <div>
              <label htmlFor="off-rent" className="block text-xs font-medium text-slate-700 mb-1">
                Rent ($/mo)
              </label>
              <input
                id="off-rent"
                type="number"
                min={100}
                max={10000000}
                required
                value={monthlyRent}
                onChange={(e) => setMonthlyRent(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <div>
              <label htmlFor="off-minterm" className="block text-xs font-medium text-slate-700 mb-1">
                Min Term (mo)
              </label>
              <input
                id="off-minterm"
                type="number"
                min={1}
                max={240}
                required
                value={minLeaseMonths}
                onChange={(e) => setMinLeaseMonths(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <div>
              <label htmlFor="off-avail" className="block text-xs font-medium text-slate-700 mb-1">
                Availability
              </label>
              <select
                id="off-avail"
                value={availabilityStatus}
                onChange={(e) => setAvailabilityStatus(e.target.value as AvailabilityStatus)}
                className="w-full px-2.5 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                <option value="available">Available</option>
                <option value="reserved">Reserved</option>
                <option value="leased">Leased</option>
                <option value="maintenance">Maintenance</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="off-desc" className="block text-xs font-medium text-slate-700 mb-1">
              Architectural & Leasing Description
            </label>
            <textarea
              id="off-desc"
              rows={3}
              required
              maxLength={BLUEPRINT_LIMITS.descriptionMax}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detail floor plate layout, natural light exposure, IT infrastructure, and build-out allowances..."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 resize-none"
            />
          </div>

          {/* Amenities Selector */}
          <div>
            <span className="block text-xs font-medium text-slate-700 mb-2">
              Amenities ({amenities.length}/{BLUEPRINT_LIMITS.amenitiesMax})
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {STANDARD_AMENITIES.map((item) => {
                const active = amenities.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleAmenity(item)}
                    className={`flex items-center justify-between px-3 py-2 text-xs font-medium rounded-lg border text-left transition-colors ${
                      active
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>{item}</span>
                    {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Property Images */}
          <div className="space-y-3">
            <span className="block text-xs font-medium text-slate-700">
              Property Photography ({imageUrls.length}/{BLUEPRINT_LIMITS.imageUrlsMax})
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {ARCHITECTURAL_IMAGE_PRESETS.map((preset) => {
                const selected = imageUrls.includes(preset.url);
                return (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => togglePresetImage(preset.url)}
                    className={`group relative rounded-lg overflow-hidden border text-left transition-all ${
                      selected ? 'border-slate-900 ring-2 ring-slate-900' : 'border-slate-200 opacity-80 hover:opacity-100'
                    }`}
                  >
                    <div className="aspect-[4/3]">
                      <ResilientImage
                        src={preset.url}
                        alt={preset.label}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-1.5 text-[11px] font-medium text-slate-800 truncate bg-white">
                      {preset.label}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <input
                type="url"
                value={customImageUrl}
                onChange={(e) => setCustomImageUrl(e.target.value)}
                placeholder="Optional external image URL (https://...)"
                className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
              <button
                type="button"
                onClick={addCustomImageUrl}
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Add URL
              </button>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors"
            >
              {saving ? 'Saving...' : initialOffice ? 'Save Changes' : 'Publish Listing'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
