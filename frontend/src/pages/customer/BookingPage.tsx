import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { Check, ChevronRight, ChevronLeft, Calendar, Clock, User, Scissors, AlertCircle } from 'lucide-react';
import { salonApi, servicesApi, staffApi, appointmentsApi } from '../../services/api.service';
import { useToast } from '../../context/ToastContext';
import type { Service, SalonStaff } from '../../types';
import { format, addDays, isToday, isTomorrow } from 'date-fns';

type Step = 1 | 2 | 3 | 4;

interface BookingState {
  services: Service[];
  staff: SalonStaff | null;
  date: Date | null;
  slot: TimeSlot | null;
  notes: string;
}

interface TimeSlot {
  startTime: string;
  endTime: string;
  label: string;
  available: boolean;
  reason?: string;
}

const STEPS = [
  { id: 1, label: 'Service' },
  { id: 2, label: 'Staff' },
  { id: 3, label: 'Date & Time' },
  { id: 4, label: 'Confirm' },
];

export default function BookingPage() {
  const { salonId } = useParams<{ salonId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [step, setStep] = useState<Step>(1);
  const [booking, setBooking] = useState<BookingState>({
    services: [], staff: null, date: null, slot: null, notes: '',
  });
  const [salon, setSalon] = useState<any>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [staffList, setStaffList] = useState<SalonStaff[]>([]);
  const [availableSlots, setAvailableSlots] = useState<TimeSlot[]>([]);
  const [slotError, setSlotError] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const slotRequestId = useRef(0);

  // Dates to show (next 14 days)
  const dateOptions = Array.from({ length: 14 }, (_, i) => addDays(new Date(), i));

  // ─── Data fetching ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (!salonId) return;
    salonApi.getById(salonId).then(r => setSalon(r.data.data)).catch(() => {});
    servicesApi.list(salonId, { isActive: true }).then(r => setServices(r.data.data || [])).catch(() => {});
  }, [salonId]);

  useEffect(() => {
    const serviceId = searchParams.get('serviceId');
    const service = services.find(item => item.id === serviceId);
    if (service) setBooking(current => current.services.length === 0 ? { ...current, services: [service] } : current);
  }, [searchParams, services]);

  useEffect(() => {
    if (!salonId || booking.services.length === 0) { setStaffList([]); return; }
    staffApi.list(salonId).then(r => {
      const allStaff = r.data.data || [];
      const qualified = allStaff.filter(staff => {
        const assignments = staff.staffServices || [];
        if (booking.services.length === 1 && assignments.length === 0) return true;
        return booking.services.every(service => assignments.some(assignment => assignment.serviceId === service.id));
      });
      setStaffList(qualified);
    }).catch(() => setStaffList([]));
  }, [salonId, booking.services]);

  const selectedDateKey = booking.date ? format(booking.date, 'yyyy-MM-dd') : '';
  const selectedStaffId = booking.staff?.id || '';
  const selectedServiceIds = booking.services.map(service => service.id);
  const selectedServiceKey = selectedServiceIds.join(',');
  const selectedServiceDuration = Math.max(1, booking.services.reduce((sum, service) => sum + (service.durationMinutes ?? service.duration ?? 30), 0));
  const selectedServicePrice = booking.services.reduce((sum, service) => sum + Number(service.price), 0);

  const refreshSlots = useCallback(async (showLoader = false) => {
    if (!salonId || !selectedStaffId || !selectedDateKey || !selectedServiceIds.length) {
      setAvailableSlots([]);
      setSlotError('');
      return;
    }
    const requestId = ++slotRequestId.current;
    if (showLoader) setLoading(true);
    try {
      const response = await appointmentsApi.getSlots(salonId, {
        staffId: selectedStaffId,
        serviceIds: selectedServiceKey,
        date: selectedDateKey,
      });
      if (requestId !== slotRequestId.current) return;
      const slots = (response.data.data as unknown as { slots?: TimeSlot[] })?.slots || [];
      const availabilityMessage = (response.data.data as unknown as { message?: string })?.message || '';
      setSlotError(availabilityMessage);
      const firstStart = slots.length ? new Date(slots[0].startTime).getTime() : 0;
      const durationAlignedSlots = slots.filter(slot => {
        const elapsedMinutes = (new Date(slot.startTime).getTime() - firstStart) / 60_000;
        return elapsedMinutes % selectedServiceDuration === 0;
      });
      setAvailableSlots(durationAlignedSlots);
      setBooking(current => current.slot && !durationAlignedSlots.some(slot => slot.startTime === current.slot?.startTime && slot.available)
        ? { ...current, slot: null }
        : current);
    } catch (error) {
      if (requestId === slotRequestId.current) {
        setAvailableSlots([]);
        const apiError = error as { response?: { data?: { message?: string } }; message?: string };
        setSlotError(apiError.response?.data?.message || apiError.message || 'Could not load available times. Please try again.');
      }
    } finally {
      if (showLoader && requestId === slotRequestId.current) setLoading(false);
    }
  }, [salonId, selectedDateKey, selectedServiceDuration, selectedServiceKey, selectedServiceIds.length, selectedStaffId]);

  useEffect(() => {
    if (!selectedStaffId || !selectedDateKey || !selectedServiceIds.length) {
      setAvailableSlots([]);
      setSlotError('');
      return;
    }
    void refreshSlots(true);
    const interval = window.setInterval(() => { void refreshSlots(); }, 15_000);
    return () => {
      slotRequestId.current += 1;
      window.clearInterval(interval);
    };
  }, [refreshSlots, selectedDateKey, selectedServiceKey, selectedStaffId]);

  // ─── Navigation ───────────────────────────────────────────────────────────
  const canGoNext = () => {
    if (step === 1) return booking.services.length > 0;
    if (step === 2) return !!booking.staff;
    if (step === 3) return !!booking.date && !!booking.slot;
    return true;
  };

  const handleSubmit = async () => {
    if (!salonId || booking.services.length === 0 || !booking.staff || !booking.date || !booking.slot?.available) return;
    setSubmitting(true);
    try {
      await appointmentsApi.book({
        salonId,
        serviceIds: booking.services.map(service => service.id),
        staffId: booking.staff.id,
        startTime: booking.slot.startTime,
        notes: booking.notes || undefined,
      });

      showToast('success', 'Booking request sent', 'The salon will notify you when it confirms your appointment.');
      navigate('/dashboard');
    } catch (err: any) {
      const msg = err?.message || 'Failed to book appointment';
      showToast('error', msg);
      void refreshSlots();
    } finally {
      setSubmitting(false);
    }
  };

  // ─── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-3xl mx-auto px-4 py-4">
          <button onClick={() => navigate('/dashboard')} className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-3">
            <ChevronLeft className="w-4 h-4" />
            Back to Dashboard
          </button>
          <h1 className="text-2xl font-bold text-gray-900">
            Book Appointment {salon ? `at ${salon.name}` : ''}
          </h1>
        </div>
      </div>

      {/* Step Progress */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-3xl mx-auto px-4 py-4">
          <div className="flex items-center">
            {STEPS.map((s, idx) => (
              <React.Fragment key={s.id}>
                <div className="flex items-center gap-2">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-colors ${
                    step > s.id ? 'bg-green-500 text-white' :
                    step === s.id ? 'bg-purple-700 text-white' :
                    'bg-gray-200 text-gray-500'
                  }`}>
                    {step > s.id ? <Check className="w-4 h-4" /> : s.id}
                  </div>
                  <span className={`text-sm font-medium hidden sm:block ${
                    step === s.id ? 'text-purple-700' : 'text-gray-500'
                  }`}>{s.label}</span>
                </div>
                {idx < STEPS.length - 1 && (
                  <div className={`flex-1 h-0.5 mx-3 ${step > s.id ? 'bg-green-500' : 'bg-gray-200'}`} />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>

      {/* Step Content */}
      <div className="max-w-3xl mx-auto px-4 py-8">
        {step === 1 && (
          <StepService services={services} selected={booking.services} onToggle={(service) => setBooking(b => {
            const selected = b.services.some(item => item.id === service.id);
            return { ...b, services: selected ? b.services.filter(item => item.id !== service.id) : [...b.services, service], staff: null, date: null, slot: null };
          })} />
        )}
        {step === 2 && (
          <StepStaff staffList={staffList} selected={booking.staff} onSelect={(s) => setBooking(b => ({ ...b, staff: s, date: null, slot: null }))} />
        )}
        {step === 3 && (
          <StepDateTime
            serviceDuration={selectedServiceDuration}
            dateOptions={dateOptions}
            selectedDate={booking.date}
            selectedSlot={booking.slot?.startTime || null}
            slots={availableSlots}
            slotError={slotError}
            loading={loading}
            onDateSelect={(d) => setBooking(b => ({ ...b, date: d, slot: null }))}
            onSlotSelect={(slot) => setBooking(b => ({ ...b, slot }))}
          />
        )}
        {step === 4 && (
          <StepConfirm
            booking={booking}
            totalDuration={selectedServiceDuration}
            totalPrice={selectedServicePrice}
            notes={booking.notes}
            onNotesChange={(notes) => setBooking(b => ({ ...b, notes }))}
          />
        )}

        {/* Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3 mt-8">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setStep(s => (s - 1) as Step)}
              disabled={step === 1}
              className="flex items-center gap-2 px-5 py-3 rounded-xl border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
              Back
            </button>
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="px-5 py-3 rounded-xl border border-red-200 text-red-700 font-medium hover:bg-red-50 transition-colors"
            >
              Cancel &amp; return to dashboard
            </button>
          </div>

          {step < 4 ? (
            <button
              onClick={() => setStep(s => (s + 1) as Step)}
              disabled={!canGoNext()}
              className="flex items-center gap-2 px-6 py-3 rounded-xl bg-purple-700 text-white font-semibold hover:bg-purple-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Continue
              <ChevronRight className="w-5 h-5" />
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="flex items-center gap-2 px-8 py-3 rounded-xl bg-amber-500 text-white font-semibold hover:bg-amber-600 disabled:opacity-40 transition-colors"
            >
              {submitting ? 'Booking...' : '✓ Confirm Booking'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Step 1: Service Selection ────────────────────────────────────────────────
function StepService({ services, selected, onToggle }: {
  services: Service[];
  selected: Service[];
  onToggle: (s: Service) => void;
}) {
  const byCategory = services.reduce<Record<string, Service[]>>((acc, s) => {
    const cat = s.category || 'Other';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(s);
    return acc;
  }, {});

  return (
    <div>
      <h2 className="text-xl font-bold text-gray-900 mb-6">Choose a Service</h2>
      <p className="-mt-4 mb-5 text-sm text-gray-500">Select one or more services to book them together.</p>
      {selected.length > 0 && (
        <div className="mb-5 rounded-xl bg-purple-50 px-4 py-3 text-sm text-purple-800">
          {selected.length} selected · {selected.reduce((sum, item) => sum + (item.durationMinutes ?? item.duration ?? 30), 0)} min · PKR {selected.reduce((sum, item) => sum + Number(item.price), 0).toLocaleString('en-PK')}
        </div>
      )}
      {services.length === 0 && (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">
          This salon is setting up its services. Please check back soon.
        </div>
      )}
      {Object.entries(byCategory).map(([category, items]) => (
        <div key={category} className="mb-6">
          <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">{category}</h3>
          <div className="space-y-3">
            {items.map(service => (
              <button
                type="button"
                key={service.id}
                disabled={!selected.some(item => item.id === service.id) && selected.length >= 10}
                onClick={() => onToggle(service)}
                className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
                  selected.some(item => item.id === service.id)
                    ? 'border-purple-700 bg-purple-50'
                    : selected.length >= 10 ? 'border-gray-200 bg-gray-50 opacity-50 cursor-not-allowed' : 'border-gray-200 bg-white hover:border-purple-300'
                }`}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-semibold text-gray-900">{service.name}</p>
                    {service.description && (
                      <p className="text-sm text-gray-500 mt-0.5 line-clamp-2">{service.description}</p>
                    )}
                    <div className="flex items-center gap-3 mt-2">
                      <span className="flex items-center gap-1 text-xs text-gray-500">
                        <Clock className="w-3.5 h-3.5" />
                        {service.durationMinutes ?? service.duration} min
                      </span>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0 ml-4">
                    <p className="font-bold text-purple-700 text-lg">PKR {Number(service.price).toLocaleString('en-PK')}</p>
                    {selected.some(item => item.id === service.id) && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-purple-700 mt-1">
                        <Check className="w-3 h-3" /> Selected
                      </span>
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Step 2: Staff Selection ───────────────────────────────────────────────────
function StepStaff({ staffList, selected, onSelect }: {
  staffList: SalonStaff[];
  selected: SalonStaff | null;
  onSelect: (s: SalonStaff) => void;
}) {
  return (
    <div>
      <h2 className="text-xl font-bold text-gray-900 mb-2">Choose Your Stylist</h2>
      <p className="text-gray-500 mb-6">All staff shown are qualified for your selected service</p>
      {staffList.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
          <User className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No staff available for this service</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {staffList.map(staff => (
            <button
              key={staff.id}
              onClick={() => onSelect(staff)}
              className={`text-left p-5 rounded-xl border-2 transition-all ${
                selected?.id === staff.id
                  ? 'border-purple-700 bg-purple-50'
                  : 'border-gray-200 bg-white hover:border-purple-300'
              }`}
            >
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-purple-100 flex items-center justify-center overflow-hidden flex-shrink-0">
                  {staff.user?.profileImage ? (
                    <img src={staff.user.profileImage} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-7 h-7 text-purple-400" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-900 truncate">
                    {staff.user?.firstName} {staff.user?.lastName}
                  </p>
                  <p className="text-sm text-purple-600">{staff.role || 'Stylist'}</p>
                  {staff.bio && (
                    <p className="text-xs text-gray-500 mt-1 line-clamp-2">{staff.bio}</p>
                  )}
                </div>
              </div>
              {selected?.id === staff.id && (
                <div className="mt-3 flex items-center gap-1 text-xs font-medium text-purple-700">
                  <Check className="w-3 h-3" /> Selected
                </div>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Step 3: Date & Time ──────────────────────────────────────────────────────
function StepDateTime({ serviceDuration, dateOptions, selectedDate, selectedSlot, slots, slotError, loading, onDateSelect, onSlotSelect }: {
  serviceDuration: number;
  dateOptions: Date[];
  selectedDate: Date | null;
  selectedSlot: string | null;
  slots: TimeSlot[];
  slotError: string;
  loading: boolean;
  onDateSelect: (d: Date) => void;
  onSlotSelect: (s: TimeSlot) => void;
}) {
  const dateLabel = (d: Date) => {
    if (isToday(d)) return 'Today';
    if (isTomorrow(d)) return 'Tomorrow';
    return format(d, 'EEE');
  };

  return (
    <div>
      <h2 className="text-xl font-bold text-gray-900 mb-6">Pick a Date & Time</h2>

      {/* Date Picker */}
      <div>
        <p className="text-sm font-medium text-gray-700 mb-3">Select Date</p>
        <div className="flex gap-2 overflow-x-auto pb-2">
          {dateOptions.map(date => (
            <button
              key={date.toISOString()}
              onClick={() => onDateSelect(date)}
              className={`flex-shrink-0 flex flex-col items-center px-4 py-3 rounded-xl border-2 transition-all min-w-[72px] ${
                selectedDate && format(selectedDate, 'yyyy-MM-dd') === format(date, 'yyyy-MM-dd')
                  ? 'border-purple-700 bg-purple-700 text-white'
                  : 'border-gray-200 bg-white text-gray-700 hover:border-purple-300'
              }`}
            >
              <span className="text-xs font-medium">{dateLabel(date)}</span>
              <span className="text-lg font-bold">{format(date, 'd')}</span>
              <span className="text-xs">{format(date, 'MMM')}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Time Slots */}
      {selectedDate && (
        <div className="mt-8">
          <p className="text-sm font-medium text-gray-700 mb-3">
            Available and booked times on {format(selectedDate, 'EEEE, MMMM d')}
          </p>
          <p className="mb-3 text-xs text-gray-500">Start times are spaced every {serviceDuration} minutes for this service.</p>
          <p className="mb-3 text-xs text-gray-400">Availability refreshes every 15 seconds.</p>
          {loading ? (
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {[...Array(12)].map((_, i) => (
                <div key={i} className="h-10 bg-gray-200 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : slots.length === 0 ? (
            <div className="flex items-center gap-2 p-4 bg-amber-50 rounded-xl text-amber-700 text-sm">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              {slotError || 'No available slots on this date. Please choose another day.'}
            </div>
          ) : (
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {slots.map(slot => (
                <button
                  key={slot.startTime}
                  type="button"
                  disabled={!slot.available}
                  title={slot.available ? 'Available' : slot.reason || 'Unavailable'}
                  onClick={() => onSlotSelect(slot)}
                  className={`min-h-12 py-2 rounded-lg text-sm font-medium leading-tight transition-colors flex flex-col items-center justify-center gap-1 ${
                    selectedSlot === slot.startTime
                      ? 'bg-purple-700 text-white'
                      : slot.available
                        ? 'bg-white border border-gray-200 text-gray-700 hover:border-purple-400'
                        : 'bg-gray-100 border border-gray-100 text-gray-400 cursor-not-allowed'
                  }`}
                >
                  <span>{slot.label}</span>
                  {!slot.available && <span className="text-[9px] uppercase tracking-wide">{slot.reason || 'Unavailable'}</span>}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Step 4: Confirm ──────────────────────────────────────────────────────────
function StepConfirm({ booking, notes, totalDuration, totalPrice, onNotesChange }: {
  booking: BookingState;
  notes: string;
  totalDuration: number;
  totalPrice: number;
  onNotesChange: (n: string) => void;
}) {
  return (
    <div>
      <h2 className="text-xl font-bold text-gray-900 mb-6">Confirm Your Booking</h2>
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden mb-6">
        <div className="bg-purple-700 p-5 text-white">
          <p className="text-purple-200 text-sm">Appointment Summary</p>
          <h3 className="text-xl font-bold mt-1">{booking.services.map(service => service.name).join(' + ')}</h3>
        </div>
        <div className="p-5 space-y-4">
          <SummaryRow icon={<Scissors className="w-5 h-5 text-purple-500" />} label="Service">
            <span className="font-medium">{booking.services.map(service => service.name).join(', ')}</span>
            <span className="text-sm text-gray-500 ml-2">({totalDuration} min total)</span>
          </SummaryRow>
          <SummaryRow icon={<User className="w-5 h-5 text-purple-500" />} label="Stylist">
            <span className="font-medium">{booking.staff?.user?.firstName} {booking.staff?.user?.lastName}</span>
          </SummaryRow>
          <SummaryRow icon={<Calendar className="w-5 h-5 text-purple-500" />} label="Date">
            <span className="font-medium">{booking.date ? format(booking.date, 'EEEE, MMMM d, yyyy') : '—'}</span>
          </SummaryRow>
          <SummaryRow icon={<Clock className="w-5 h-5 text-purple-500" />} label="Time">
            <span className="font-medium">{booking.slot?.label || '—'}</span>
          </SummaryRow>
          <div className="pt-4 border-t border-gray-100">
            <div className="flex justify-between">
              <span className="text-gray-600">Service Price</span>
              <span className="text-xl font-bold text-purple-700">
                PKR {totalPrice.toLocaleString('en-PK')}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Special Notes <span className="text-gray-400 font-normal">(optional)</span>
        </label>
        <textarea
          value={notes}
          onChange={e => onNotesChange(e.target.value)}
          placeholder="Any special requests or notes for your stylist..."
          rows={3}
          className="w-full px-4 py-3 rounded-xl border border-gray-300 text-gray-900 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
        />
      </div>

      <div className="mt-4 p-4 bg-blue-50 rounded-xl text-sm text-blue-700">
        Your booking request will appear in notifications. We’ll notify you when the salon confirms it.
      </div>
    </div>
  );
}

function SummaryRow({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex-shrink-0">{icon}</div>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-gray-500 mb-0.5">{label}</p>
        <div className="flex items-center flex-wrap">{children}</div>
      </div>
    </div>
  );
}
