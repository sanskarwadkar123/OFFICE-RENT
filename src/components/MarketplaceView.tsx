import React, { useMemo, useState } from 'react';
import { ArrowRight, Building2, MapPin, Maximize2, Search, SlidersHorizontal, Users } from 'lucide-react';
import {
  type ActivePanel,
  type BuildingClass,
  HERO_BANNER_IMAGE,
  type OfficeListing,
} from '../types/marketplace';
import { ResilientImage } from './ResilientImage';
import { StatusText } from './StatusText';

interface MarketplaceViewProps {
  offices: OfficeListing[];
  loading: boolean;
  onSelectOffice: (office: OfficeListing) => void;
  onNavigatePanel: (panel: ActivePanel) => void;
}

export function MarketplaceView({
  offices,
  loading,
  onSelectOffice,
  onNavigatePanel,
}: MarketplaceViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState<string>('all');
  const [selectedClass, setSelectedClass] = useState<string>('all');
  const [selectedAvailability, setSelectedAvailability] = useState<string>('all');
  const [minCapacity, setMinCapacity] = useState<number>(0);
  const [maxRent, setMaxRent] = useState<number>(0);
  const [sortBy, setSortBy] = useState<'newest' | 'rent_asc' | 'rent_desc' | 'area_desc'>('newest');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  const cities = useMemo(() => {
    const unique = Array.from(new Set(offices.map((o) => o.city).filter(Boolean)));
    return unique.sort();
  }, [offices]);

  const filteredOffices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = offices.filter((office) => {
      if (selectedCity !== 'all' && office.city !== selectedCity) return false;
      if (selectedClass !== 'all' && office.buildingClass !== (selectedClass as BuildingClass)) {
        return false;
      }
      if (selectedAvailability !== 'all' && office.availabilityStatus !== selectedAvailability) {
        return false;
      }
      if (minCapacity > 0 && office.capacity < minCapacity) return false;
      if (maxRent > 0 && office.monthlyRent > maxRent) return false;
      if (!q) return true;
      return (
        office.title.toLowerCase().includes(q) ||
        office.city.toLowerCase().includes(q) ||
        office.district.toLowerCase().includes(q) ||
        office.address.toLowerCase().includes(q) ||
        office.landlordCompany.toLowerCase().includes(q) ||
        office.amenities.some((a) => a.toLowerCase().includes(q))
      );
    });

    if (sortBy === 'rent_asc') return [...list].sort((a, b) => a.monthlyRent - b.monthlyRent);
    if (sortBy === 'rent_desc') return [...list].sort((a, b) => b.monthlyRent - a.monthlyRent);
    if (sortBy === 'area_desc') return [...list].sort((a, b) => b.areaSqFt - a.areaSqFt);
    return list;
  }, [offices, searchQuery, selectedCity, selectedClass, selectedAvailability, minCapacity, maxRent, sortBy]);

  const totalSqFt = useMemo(
    () => offices.reduce((sum, o) => sum + o.areaSqFt, 0),
    [offices]
  );
  const availableCount = useMemo(
    () => offices.filter((o) => o.availabilityStatus === 'available').length,
    [offices]
  );

  return (
    <div className="space-y-12 pb-16">
      {/* Architectural Hero Split */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between py-2">
              <div>
                <p className="text-xs font-medium text-slate-500 mb-3">
                  Enterprise Commercial Real Estate · Verified Institutional Portfolios
                </p>
                <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-semibold tracking-tight text-slate-900 leading-[1.12] text-balance">
                  Executive office floors built for scaling organizations.
                </h1>
                <p className="mt-4 text-base text-slate-600 leading-relaxed max-w-xl">
                  Discover vetted Class A+ suites, adaptive-reuse headquarters, and turnkey regional hubs.
                  Submit lease inquiries, manage corporate compliance documentation, and coordinate tours in
                  one transparent marketplace.
                </p>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a
                  href="#office-directory"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  Browse Available Spaces
                  <ArrowRight className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={() => onNavigatePanel('landlord')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  List Commercial Property
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] lg:min-h-[380px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <ResilientImage
                  src={HERO_BANNER_IMAGE}
                  alt="Flagship corporate office floor overlooking metropolitan skyline"
                  fallbackLabel="Flagship Executive Office Floor"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Full-width 4-Column Quantitative Strip */}
          <div className="mt-10 pt-8 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <div className="text-xs text-slate-500">Approved Spaces</div>
              <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
                {offices.length}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Ready for Immediate Move-In</div>
              <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
                {availableCount}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Total Leasable Floor Area</div>
              <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
                {totalSqFt.toLocaleString()} sq ft
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Primary Markets</div>
              <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
                {cities.length || 1}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Search & Filter Directory */}
      <section id="office-directory" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by building, district, city, or amenity..."
                aria-label="Search office spaces"
                className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div className="md:col-span-2">
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                aria-label="Filter by city"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                <option value="all">All Cities</option>
                {cities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                aria-label="Filter by building class"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                <option value="all">All Classes</option>
                <option value="Class A+">Class A+</option>
                <option value="Class A">Class A</option>
                <option value="Class B+">Class B+</option>
                <option value="Campus">Campus</option>
              </select>
            </div>

            <div className="md:col-span-3 flex items-center gap-2">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                aria-label="Sort listings"
                className="flex-1 px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                <option value="newest">Newest Listed</option>
                <option value="rent_asc">Rent: Low to High</option>
                <option value="rent_desc">Rent: High to Low</option>
                <option value="area_desc">Largest Floor Plate</option>
              </select>
              <button
                type="button"
                onClick={() => setShowAdvancedFilters((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium border rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  showAdvancedFilters
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" />
                Filters
              </button>
            </div>
          </div>

          {showAdvancedFilters && (
            <div className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="filter-avail" className="block text-xs font-medium text-slate-700 mb-1">
                  Availability
                </label>
                <select
                  id="filter-avail"
                  value={selectedAvailability}
                  onChange={(e) => setSelectedAvailability(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                >
                  <option value="all">All Statuses</option>
                  <option value="available">Available Now</option>
                  <option value="reserved">Reserved</option>
                  <option value="leased">Leased</option>
                </select>
              </div>
              <div>
                <label htmlFor="filter-cap" className="block text-xs font-medium text-slate-700 mb-1">
                  Minimum Workstations
                </label>
                <input
                  id="filter-cap"
                  type="number"
                  min={0}
                  value={minCapacity || ''}
                  onChange={(e) => setMinCapacity(Number(e.target.value) || 0)}
                  placeholder="e.g. 40"
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="filter-rent" className="block text-xs font-medium text-slate-700 mb-1">
                  Max Monthly Budget ($)
                </label>
                <input
                  id="filter-rent"
                  type="number"
                  min={0}
                  step={1000}
                  value={maxRent || ''}
                  onChange={(e) => setMaxRent(Number(e.target.value) || 0)}
                  placeholder="e.g. 50000"
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
                />
              </div>
            </div>
          )}
        </div>

        {/* Results Header */}
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">
            Verified Commercial Spaces
          </h2>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            Showing {filteredOffices.length} of {offices.length}
          </span>
        </div>

        {/* Listing Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/3] bg-slate-200" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-1/2 bg-slate-200 rounded" />
                  <div className="h-5 w-4/5 bg-slate-200 rounded" />
                  <div className="h-4 w-2/3 bg-slate-200 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredOffices.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
            <Building2 className="w-9 h-9 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-slate-900">No matching office spaces found</h3>
            <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
              {offices.length === 0
                ? 'No approved listings have been published yet. Sign in as a Landlord to submit a property or as Platform Admin to publish the flagship portfolio.'
                : 'Try clearing one of your city, capacity, or monthly rent filters.'}
            </p>
            {offices.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCity('all');
                  setSelectedClass('all');
                  setSelectedAvailability('all');
                  setMinCapacity(0);
                  setMaxRent(0);
                }}
                className="mt-4 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800"
              >
                Reset All Filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredOffices.map((office) => (
              <article
                key={office.id}
                className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:border-slate-300 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onSelectOffice(office)}
                  className="aspect-[4/3] w-full overflow-hidden bg-slate-100 text-left block focus:outline-none"
                >
                  <ResilientImage
                    src={office.imageUrls[0]}
                    alt={office.title}
                    fallbackLabel={office.title}
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                  />
                </button>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1.5">
                      <span className="truncate">
                        {office.city} · {office.district} · {office.buildingClass}
                      </span>
                      <StatusText status={office.availabilityStatus} />
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectOffice(office)}
                      className="text-left block w-full"
                    >
                      <h3 className="text-base font-semibold text-slate-900 group-hover:text-slate-700 line-clamp-2 leading-snug">
                        {office.title}
                      </h3>
                    </button>

                    <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{office.address}</span>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-200 space-y-3">
                    <div className="flex items-center justify-between text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                        <Maximize2 className="w-3.5 h-3.5 text-slate-400" />
                        {office.areaSqFt.toLocaleString()} sq ft
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        {office.capacity} desks
                      </span>
                      <span className="font-mono tabular-nums text-slate-500">
                        {office.minLeaseMonths}m min
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <span className="text-lg font-semibold font-mono tabular-nums text-slate-900">
                          ${office.monthlyRent.toLocaleString()}
                        </span>
                        <span className="text-xs text-slate-500"> / mo</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectOffice(office)}
                        className="px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                      >
                        View & Inquire
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
