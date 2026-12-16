import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, PhoneCall } from 'lucide-react';

const highlights = [
  {
    value: '20+ Years',
    label: 'Serving Chennai since 2003',
  },
  {
    value: '100% OEM',
    label: 'Genuine bearings, seals & copper winding',
  },
  {
    value: '48h Avg',
    label: 'Priority turnaround with service warranty',
  },
];

const HeroSection = () => {
  return (
    <section className="bg-[#FAFAFA] pt-32 pb-20 sm:pt-40 sm:pb-28">
      <div className="max-w-6xl mx-auto px-5 sm:px-6">
        <div className="max-w-3xl">
          <p className="text-xs sm:text-sm font-medium uppercase tracking-[0.16em] text-[#0c2d51] mb-5">
            Motor Service Center · Mannady, Chennai
          </p>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-slate-900 leading-[1.08] mb-6">
            Expert Pump &amp; Motor Repair in Chennai.
          </h1>

          <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mb-10">
            Over 20 years of engineering trust. Specialists in Borewell,
            Dewatering, Sewage, and Pressure Pumps with precision rewinding,
            genuine OEM spares, and digital job tracking.
          </p>

          <div className="flex flex-wrap items-center gap-3.5">
            <a
              href="#pickup-form"
              className="group inline-flex items-center gap-2 bg-[#0c2d51] hover:bg-[#133b68] text-white text-sm sm:text-base font-medium py-3 px-6 rounded-lg transition-colors"
            >
              Schedule a Pickup
              <ArrowRight
                size={17}
                className="transition-transform group-hover:translate-x-0.5"
              />
            </a>

            <Link
              to="/login"
              className="inline-flex items-center gap-2 bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-sm sm:text-base font-medium py-3 px-6 rounded-lg transition-colors"
            >
              Track My Repair
            </Link>

            <a
              href="tel:+919382222797"
              className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#0c2d51] px-2 py-2 transition-colors"
            >
              <PhoneCall size={16} className="text-slate-400" />
              +91 93822 22797
            </a>
          </div>
        </div>

        {/* Minimal Trust Strip */}
        <div className="mt-16 sm:mt-20 pt-8 border-t border-slate-200/80 grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8">
          {highlights.map((item) => (
            <div key={item.value}>
              <p className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">
                {item.value}
              </p>
              <p className="text-sm text-slate-500 mt-1">{item.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
