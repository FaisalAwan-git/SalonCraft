import { Link } from 'react-router-dom';
import {
  Calendar, Users, TrendingUp, Bot, BarChart3, Building2,
  CheckCircle, Star, Scissors, ArrowRight, Clock, Shield,
} from 'lucide-react';

const features = [
  { icon: Calendar, title: 'Online Appointment Booking', description: 'Customers book 24/7 from any device. Real-time availability, instant confirmations, and zero double-bookings.', color: 'text-purple-600 bg-purple-100' },
  { icon: Users, title: 'Smart Staff Scheduling', description: "Manage staff rosters, assign services, and view each team member's appointment calendar in one place.", color: 'text-blue-600 bg-blue-100' },
  { icon: TrendingUp, title: 'Automated Commission Engine', description: 'Configurable commission rules per staff and service. Instant, accurate calculations — no more manual spreadsheets.', color: 'text-amber-600 bg-amber-100' },
  { icon: Bot, title: 'AI-Powered Assistant', description: 'Google Gemini-powered chatbot answers customer questions, recommends services, and helps with appointment queries.', color: 'text-emerald-600 bg-emerald-100' },
  { icon: BarChart3, title: 'Business Analytics', description: 'Visualize revenue trends, track popular services, monitor staff performance, and make data-driven decisions.', color: 'text-rose-600 bg-rose-100' },
  { icon: Building2, title: 'Multi-Salon Support', description: 'Manage multiple locations under one account with complete data isolation between salons.', color: 'text-indigo-600 bg-indigo-100' },
];

const steps = [
  { step: '01', title: 'Create Your Salon Profile', description: "Sign up as a salon owner, add your services, set your team's schedules, and configure commission rules in minutes." },
  { step: '02', title: 'Customers Book Online', description: 'Your customers discover your salon, browse services, choose their preferred stylist, and book their slot instantly.' },
  { step: '03', title: 'Manage & Grow', description: 'Track revenue, view automated commission reports, and use AI insights to continuously improve your business.' },
];

const testimonials = [
  { name: 'Ayesha Khan', role: "Owner, Ayesha's Beauty Lounge – Lahore", content: 'SalonCraft transformed how I run my salon. Commission calculations that used to take me Sunday evenings now happen automatically. My staff loves the transparency too.', rating: 5 },
  { name: 'Bilal Raza', role: 'Regular Customer – Karachi', content: "Finally I can book my barber without calling 10 times hoping someone picks up. I see real availability, pick my preferred barber, and get a confirmation immediately.", rating: 5 },
];

export function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur-sm border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center">
                <Scissors className="w-4 h-4 text-white" />
              </div>
              <span className="font-display font-bold text-xl text-gray-900">SalonCraft</span>
            </Link>
            <div className="hidden md:flex items-center gap-8">
              <a href="#features" className="text-sm font-medium text-gray-600 hover:text-purple-700 transition-colors">Features</a>
              <a href="#how-it-works" className="text-sm font-medium text-gray-600 hover:text-purple-700 transition-colors">How It Works</a>
              <a href="#testimonials" className="text-sm font-medium text-gray-600 hover:text-purple-700 transition-colors">Reviews</a>
            </div>
            <div className="flex items-center gap-3">
              <Link to="/login" className="hidden sm:inline-flex text-sm font-medium text-gray-700 hover:text-purple-700 transition-colors px-3 py-2">Sign In</Link>
              <Link to="/register?role=CUSTOMER" className="inline-flex items-center gap-1.5 bg-purple-800 hover:bg-purple-900 text-white text-sm font-semibold px-5 py-2.5 rounded-lg transition-colors">
                Get Started <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-purple-900 via-purple-800 to-violet-900 text-white">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-10 w-72 h-72 bg-white rounded-full blur-3xl"></div>
          <div className="absolute bottom-20 right-10 w-96 h-96 bg-amber-400 rounded-full blur-3xl"></div>
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 lg:py-32">
          <div className="max-w-3xl">
            <h1 className="font-display text-5xl lg:text-6xl font-bold leading-tight mb-6">
              Run Your Salon{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-amber-500">Smarter</span>
              , Not Harder
            </h1>
            <p className="text-xl text-purple-100 leading-relaxed mb-10 max-w-2xl">
              SalonCraft automates appointment booking, staff scheduling, and commission calculations so you can focus on what matters — delivering exceptional salon experiences.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Link to="/register?role=CUSTOMER" className="inline-flex items-center justify-center gap-2 bg-white text-purple-900 font-bold text-base px-8 py-4 rounded-xl hover:bg-purple-50 transition-colors shadow-lg">
                <Calendar className="w-5 h-5" /> Book an Appointment
              </Link>
              <Link to="/register?role=SALON_OWNER" className="inline-flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-600 text-white font-bold text-base px-8 py-4 rounded-xl transition-colors shadow-lg">
                <Building2 className="w-5 h-5" /> List Your Salon
              </Link>
            </div>
            <div className="flex flex-wrap gap-6 mt-10 text-sm text-purple-200">
              <div className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-emerald-400" /> No credit card required</div>
              <div className="flex items-center gap-2"><Shield className="w-4 h-4 text-emerald-400" /> Secure &amp; encrypted</div>
              <div className="flex items-center gap-2"><Clock className="w-4 h-4 text-emerald-400" /> Setup in 10 minutes</div>
            </div>
          </div>
        </div>
        <div className="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1440 80" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M0 80L1440 80L1440 40C1200 0 960 80 720 40C480 0 240 80 0 40V80Z" fill="white" />
          </svg>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-sm font-semibold text-purple-700 tracking-wider uppercase">Features</span>
            <h2 className="font-display text-4xl font-bold text-gray-900 mt-2 mb-4">Everything Your Salon Needs</h2>
            <p className="text-lg text-gray-600">From online bookings to automated commissions — SalonCraft handles the complexity so you don't have to.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature) => (
              <div key={feature.title} className="group p-6 rounded-2xl border border-gray-100 hover:border-purple-200 hover:shadow-lg transition-all duration-200">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${feature.color}`}>
                  <feature.icon className="w-6 h-6" />
                </div>
                <h3 className="font-semibold text-gray-900 text-lg mb-2">{feature.title}</h3>
                <p className="text-gray-600 text-sm leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-sm font-semibold text-purple-700 tracking-wider uppercase">Process</span>
            <h2 className="font-display text-4xl font-bold text-gray-900 mt-2 mb-4">Up and Running in Minutes</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {steps.map((step, index) => (
              <div key={step.step} className="relative text-center">
                {index < steps.length - 1 && <div className="hidden md:block absolute top-10 left-1/2 w-full h-0.5 bg-purple-200 z-0"></div>}
                <div className="relative z-10">
                  <div className="w-20 h-20 rounded-full gradient-primary flex items-center justify-center mx-auto mb-6 shadow-lg shadow-purple-200">
                    <span className="font-display text-2xl font-bold text-white">{step.step}</span>
                  </div>
                  <h3 className="font-semibold text-gray-900 text-xl mb-3">{step.title}</h3>
                  <p className="text-gray-600 text-sm leading-relaxed max-w-xs mx-auto">{step.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section id="testimonials" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-sm font-semibold text-purple-700 tracking-wider uppercase">Testimonials</span>
            <h2 className="font-display text-4xl font-bold text-gray-900 mt-2 mb-4">Loved by Salon Owners &amp; Customers</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {testimonials.map((t) => (
              <div key={t.name} className="bg-gray-50 rounded-2xl p-8 border border-gray-100">
                <div className="flex gap-1 mb-4">{Array.from({ length: t.rating }).map((_, i) => <Star key={i} className="w-5 h-5 fill-amber-400 text-amber-400" />)}</div>
                <blockquote className="text-gray-700 text-base leading-relaxed mb-6">"{t.content}"</blockquote>
                <div><p className="font-semibold text-gray-900">{t.name}</p><p className="text-sm text-gray-500">{t.role}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 gradient-primary text-white">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="font-display text-4xl font-bold mb-4">Ready to Transform Your Salon?</h2>
          <p className="text-purple-100 text-lg mb-10 max-w-2xl mx-auto">Join salon owners who've automated their operations with SalonCraft. Start for free, no credit card required.</p>
          <Link to="/register?role=SALON_OWNER" className="inline-flex items-center gap-2 bg-white text-purple-900 font-bold text-base px-10 py-4 rounded-xl hover:bg-purple-50 transition-colors shadow-lg">
            List Your Salon <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg gradient-primary flex items-center justify-center"><Scissors className="w-3.5 h-3.5 text-white" /></div>
              <span className="font-display font-bold text-white">SalonCraft</span>
            </div>
            <p className="text-sm">© {new Date().getFullYear()} SalonCraft. University FYP Project. All rights reserved.</p>
            <div className="flex gap-6 text-sm">
              <Link to="/login" className="hover:text-white transition-colors">Sign In</Link>
              <Link to="/register?role=CUSTOMER" className="hover:text-white transition-colors">Register</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
