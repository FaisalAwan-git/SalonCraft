import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { MapPin, Clock, Star, Scissors, ChevronRight, ArrowLeft } from 'lucide-react';
import { salonApi, servicesApi, reviewsApi } from '../../services/api.service';
import type { Salon, Service } from '../../types';

export default function SalonDetailPage() {
  const { salonId } = useParams<{ salonId: string }>();
  const navigate = useNavigate();
  const [salon, setSalon] = useState<Salon | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'services' | 'reviews'>('services');

  useEffect(() => {
    if (!salonId) return;
    Promise.all([
      salonApi.getById(salonId),
      servicesApi.list(salonId, { isActive: true }),
      reviewsApi.getSalonReviews(salonId).catch(() => ({ data: { data: { reviews: [] } } })),
    ]).then(([salonRes, svcRes, revRes]) => {
      setSalon(salonRes.data.data);
      setServices(svcRes.data.data || []);
      setReviews((revRes.data.data as { reviews?: any[] })?.reviews || []);
    }).finally(() => setLoading(false));
  }, [salonId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-purple-700" />
      </div>
    );
  }

  if (!salon) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center gap-4">
        <Scissors className="w-16 h-16 text-gray-300" />
        <p className="text-gray-500">Salon not found</p>
        <button onClick={() => navigate('/salons')} className="text-purple-700 hover:underline">
          Browse all salons
        </button>
      </div>
    );
  }

  const byCategory = services.reduce<Record<string, Service[]>>((acc, s) => {
    const cat = s.category || 'Other';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(s);
    return acc;
  }, {});
  const todayKey = new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'Asia/Karachi' })
    .format(new Date()).toUpperCase();
  const todayHours = salon.businessHours?.[todayKey];
  const formatTime = (time: string) => {
    const [hour, minute] = time.split(':').map(Number);
    return `${hour % 12 || 12}:${String(minute).padStart(2, '0')} ${hour >= 12 ? 'PM' : 'AM'}`;
  };
  const hoursLabel = todayHours
    ? todayHours.isOpen ? `${formatTime(todayHours.openTime)} – ${formatTime(todayHours.closeTime)}` : 'Closed today'
    : `${salon.openingTime || '10:00 AM'} – ${salon.closingTime || '10:00 PM'}`;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Cover Image */}
      <div className="relative h-64 md:h-80 bg-gradient-to-br from-purple-800 to-purple-600">
        {salon.coverImage && (
          <img src={salon.coverImage} alt={salon.name} className="w-full h-full object-cover" />
        )}
        <div className="absolute inset-0 bg-black/30" />
        <button
          onClick={() => navigate(-1)}
          className="absolute top-4 left-4 p-2 bg-black/30 backdrop-blur-sm rounded-xl text-white hover:bg-black/50 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="absolute bottom-6 left-6 right-6 flex items-end justify-between">
          <div className="flex items-center gap-4">
            {salon.logoUrl ? (
              <img src={salon.logoUrl} alt="" className="w-16 h-16 rounded-2xl border-2 border-white shadow-lg object-cover bg-white" />
            ) : (
              <div className="w-16 h-16 rounded-2xl border-2 border-white shadow-lg bg-purple-200 flex items-center justify-center">
                <Scissors className="w-8 h-8 text-purple-600" />
              </div>
            )}
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-white drop-shadow">{salon.name}</h1>
              <div className="flex items-center gap-2 mt-1">
                <MapPin className="w-4 h-4 text-white/80" />
                <span className="text-white/80 text-sm">{salon.city}</span>
              </div>
            </div>
          </div>
          <button
            onClick={() => navigate(`/salons/${salon.id}/book`)}
            className="hidden sm:flex items-center gap-2 px-6 py-3 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl shadow-lg transition-colors"
          >
            Book Now
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-6">
        {/* Info Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded-2xl border border-gray-200 p-4 flex items-center gap-3">
            <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
            <div>
              <p className="text-sm text-gray-500">Rating</p>
              <p className="font-bold text-gray-900">
                {salon.averageRating ? salon.averageRating.toFixed(1) : 'No reviews'}
                <span className="text-sm font-normal text-gray-500 ml-1">({salon.reviewCount ?? 0})</span>
              </p>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-gray-200 p-4 flex items-center gap-3">
            <Clock className="w-5 h-5 text-purple-500" />
            <div>
              <p className="text-sm text-gray-500">Hours today</p>
              <p className="font-bold text-gray-900">
                {hoursLabel}
              </p>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-gray-200 p-4 flex items-center gap-3">
            <Scissors className="w-5 h-5 text-green-500" />
            <div>
              <p className="text-sm text-gray-500">Services</p>
              <p className="font-bold text-gray-900">{services.length} available</p>
            </div>
          </div>
        </div>

        {/* Description */}
        {salon.description && (
          <div className="bg-white rounded-2xl border border-gray-200 p-5 mb-6">
            <h2 className="font-bold text-gray-900 mb-2">About</h2>
            <p className="text-gray-600 text-sm leading-relaxed">{salon.description}</p>
          </div>
        )}

        {/* Mobile Book Button */}
        <button
          onClick={() => navigate(`/salons/${salon.id}/book`)}
          className="sm:hidden w-full py-4 bg-amber-500 text-white font-bold rounded-2xl mb-6 hover:bg-amber-600 transition-colors"
        >
          Book an Appointment
        </button>

        {/* Tabs */}
        <div className="flex gap-1 mb-5 bg-gray-100 p-1 rounded-xl w-fit">
          {(['services', 'reviews'] as const).map(t => (
            <button
              key={t}
              onClick={() => setActiveTab(t)}
              className={`px-6 py-2 rounded-lg text-sm font-medium transition-colors capitalize ${
                activeTab === t ? 'bg-white text-purple-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {activeTab === 'services' ? (
          <div>
            {Object.keys(byCategory).length === 0 ? (
              <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-gray-200">
                <Scissors className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">No services available</p>
              </div>
            ) : (
              Object.entries(byCategory).map(([category, items]) => (
                <div key={category} className="mb-6">
                  <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3 px-1">{category}</h3>
                  <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden divide-y divide-gray-100">
                    {items.map(service => (
                      <div key={service.id} className="p-4 flex items-center justify-between hover:bg-gray-50 transition-colors">
                        <div>
                          <p className="font-semibold text-gray-900">{service.name}</p>
                          {service.description && (
                            <p className="text-sm text-gray-500 mt-0.5">{service.description}</p>
                          )}
                          <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {service.durationMinutes ?? service.duration} min
                          </p>
                        </div>
                        <div className="text-right flex-shrink-0 ml-4">
                          <p className="font-bold text-purple-700">PKR {Number(service.price).toLocaleString('en-PK')}</p>
                          <button
                            onClick={() => navigate(`/salons/${salon.id}/book?serviceId=${service.id}`)}
                            className="text-xs text-amber-600 hover:text-amber-700 font-medium mt-1 transition-colors"
                          >
                            Book →
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          <div>
            {reviews.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-gray-200">
                <Star className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">No reviews yet</p>
                <p className="text-sm text-gray-400 mt-1">Be the first to leave a review</p>
              </div>
            ) : (
              <div className="space-y-4">
                {reviews.map((review: any) => (
                  <div key={review.id} className="bg-white rounded-2xl border border-gray-200 p-5">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <p className="font-semibold text-gray-900">
                          {review.customer?.firstName} {review.customer?.lastName}
                        </p>
                        <p className="text-xs text-gray-500">
                          {review.appointment?.service?.name}
                          {review.staff && ` · ${review.staff?.user?.firstName} ${review.staff?.user?.lastName}`}
                        </p>
                      </div>
                      <div className="flex">
                        {[1, 2, 3, 4, 5].map(star => (
                          <Star key={star} className={`w-4 h-4 ${star <= review.rating ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}`} />
                        ))}
                      </div>
                    </div>
                    {review.comment && <p className="text-gray-600 text-sm">{review.comment}</p>}
                    {review.ownerReply && (
                      <div className="mt-3 pl-4 border-l-2 border-purple-200">
                        <p className="text-xs font-semibold text-purple-700 mb-1">Owner Reply</p>
                        <p className="text-sm text-gray-600 italic">{review.ownerReply}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
