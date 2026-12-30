import { useNavigate } from 'react-router-dom';
import React, { useState, useEffect, useCallback } from 'react';
import { Search, MapPin, Star, Clock, Scissors, ChevronLeft } from 'lucide-react';
import { salonApi } from '../../services/api.service';
import type { Salon } from '../../types';

const CITIES = ['All Cities', 'Lahore', 'Karachi', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Multan'];
const SORT_OPTIONS = [
  { value: 'rating', label: 'Top Rated' },
  { value: 'newest', label: 'Newest' },
  { value: 'name', label: 'Name A–Z' },
];

export default function SalonDiscovery() {
  const navigate = useNavigate();
  const [salons, setSalons] = useState<Salon[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [city, setCity] = useState('All Cities');
  const [sortBy, setSortBy] = useState('rating');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchSalons = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const params: Record<string, any> = { page, limit: 12, sortBy };
      if (search.trim()) params.search = search.trim();
      if (city !== 'All Cities') params.city = city;

      const res = await salonApi.list(params);
      const result = res.data.data as unknown as { items?: Salon[]; pagination?: { totalPages?: number } };
      setSalons(result.items || []);
      setTotalPages(result.pagination?.totalPages || 1);
    } catch {
      setSalons([]);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [search, city, sortBy, page]);

  useEffect(() => {
    const timer = setTimeout(fetchSalons, 300);
    return () => clearTimeout(timer);
  }, [fetchSalons]);

  useEffect(() => {
    const refreshIfVisible = () => {
      if (document.visibilityState === 'visible') void fetchSalons(true);
    };
    const interval = window.setInterval(refreshIfVisible, 60_000);
    document.addEventListener('visibilitychange', refreshIfVisible);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', refreshIfVisible);
    };
  }, [fetchSalons]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setPage(1);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Search Bar */}
      <div className="bg-gradient-to-r from-purple-900 via-purple-800 to-purple-700 py-16">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <div className="mb-6 flex justify-start">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="inline-flex items-center gap-1 rounded-lg border border-white/30 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-white/10"
            >
              <ChevronLeft className="h-4 w-4" />
              Back to Dashboard
            </button>
          </div>
          <h1 className="text-4xl font-bold text-white mb-3 font-display">
            Find Your Perfect Salon
          </h1>
          <p className="text-purple-200 mb-8 text-lg">
            Discover top-rated salons near you and book instantly
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
              placeholder="Search salon names..."
                value={search}
                onChange={handleSearchChange}
                className="w-full pl-12 pr-4 py-4 rounded-xl text-gray-900 text-lg shadow-lg focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>
            <select
              value={city}
              onChange={(e) => { setCity(e.target.value); setPage(1); }}
              className="px-5 py-4 rounded-xl text-gray-900 text-lg shadow-lg focus:outline-none focus:ring-2 focus:ring-amber-400 bg-white"
            >
              {CITIES.map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-500 font-medium">
              {loading ? 'Loading...' : `${salons.length} salons found`}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-500">Sort by:</span>
            {SORT_OPTIONS.map(opt => (
              <button
                key={opt.value}
                onClick={() => { setSortBy(opt.value); setPage(1); }}
                className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                  sortBy === opt.value
                    ? 'bg-purple-100 text-purple-700'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Results Grid */}
      <div className="max-w-7xl mx-auto px-4 py-10">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="bg-white rounded-2xl shadow-sm animate-pulse">
                <div className="h-48 bg-gray-200 rounded-t-2xl" />
                <div className="p-4 space-y-3">
                  <div className="h-4 bg-gray-200 rounded w-3/4" />
                  <div className="h-3 bg-gray-200 rounded w-1/2" />
                  <div className="h-3 bg-gray-200 rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : salons.length === 0 ? (
          <div className="text-center py-24">
            <Scissors className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-600 mb-2">No salons found</h3>
            <p className="text-gray-400">Try adjusting your search or city filter</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {salons.map(salon => (
                <SalonCard key={salon.id} salon={salon} />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex justify-center gap-2 mt-10">
                {[...Array(totalPages)].map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setPage(i + 1)}
                    className={`w-10 h-10 rounded-full font-medium text-sm transition-colors ${
                      page === i + 1
                        ? 'bg-purple-700 text-white'
                        : 'bg-white text-gray-600 hover:bg-purple-50 border border-gray-200'
                    }`}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function SalonCard({ salon }: { salon: Salon }) {
  const navigate = useNavigate();

  return (
    <div
      className="bg-white rounded-2xl shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer group border border-gray-100 overflow-hidden"
      onClick={() => navigate(`/salons/${salon.slug || salon.id}`)}
    >
      {/* Cover Image */}
      <div className="relative h-48 bg-gradient-to-br from-purple-100 to-purple-200 overflow-hidden">
        {salon.coverImage ? (
          <img
            src={salon.coverImage}
            alt={salon.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Scissors className="w-12 h-12 text-purple-400" />
          </div>
        )}
        {/* Logo overlay */}
        {salon.logoUrl && (
          <div className="absolute bottom-3 left-3 w-12 h-12 rounded-xl overflow-hidden border-2 border-white shadow-md">
            <img src={salon.logoUrl} alt="" className="w-full h-full object-cover" />
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-4">
        <h3 className="font-bold text-gray-900 text-lg leading-tight group-hover:text-purple-700 transition-colors truncate">
          {salon.name}
        </h3>

        <div className="flex items-center gap-1.5 mt-1 text-sm text-gray-500">
          <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
          <span className="truncate">{salon.city || 'Location unavailable'}</span>
        </div>

        {/* Rating */}
        <div className="flex items-center gap-1.5 mt-2">
          <div className="flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map(star => (
              <Star
                key={star}
                className={`w-3.5 h-3.5 ${
                  star <= Math.round(salon.averageRating ?? 0)
                    ? 'fill-amber-400 text-amber-400'
                    : 'text-gray-300'
                }`}
              />
            ))}
          </div>
          <span className="text-sm font-medium text-gray-700">
            {salon.averageRating ? salon.averageRating.toFixed(1) : 'New'}
          </span>
          {(salon.reviewCount ?? 0) > 0 && (
            <span className="text-xs text-gray-400">({salon.reviewCount})</span>
          )}
        </div>

        {/* Hours */}
        {salon.openingTime && (
          <div className="flex items-center gap-1.5 mt-2 text-xs text-gray-500">
            <Clock className="w-3.5 h-3.5" />
            <span>{salon.openingTime} – {salon.closingTime}</span>
          </div>
        )}

        {/* CTA */}
        <button
          className="w-full mt-4 py-2 rounded-xl bg-purple-700 text-white text-sm font-semibold hover:bg-purple-800 transition-colors"
          onClick={(e) => { e.stopPropagation(); navigate(`/salons/${salon.id}/book`); }}
        >
          Book Now
        </button>
      </div>
    </div>
  );
}
