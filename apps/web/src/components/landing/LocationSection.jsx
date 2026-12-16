import React, { Suspense } from 'react';
import { MapPin, Clock, Phone, ExternalLink } from 'lucide-react';
import PickupForm from './PickupForm';

const MapPlaceholder = () => (
  <div className="w-full h-full bg-slate-100 flex items-center justify-center text-slate-500">
    <span className="text-sm">Loading Mannady Workshop Map...</span>
  </div>
);

const LocationSection = () => {
  return (
    <section id="location" className="bg-[#FAFAFA] py-20 sm:py-24 scroll-mt-20">
      <div className="max-w-6xl mx-auto px-5 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left: Pickup Request Form */}
          <div className="lg:col-span-5">
            <PickupForm />
          </div>

          {/* Right: Workshop Details + Map */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#0c2d51] mb-2">
                North Chennai Workshop
              </p>
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 mb-3">
                Visit Our Mannady Workshop
              </h2>
              <p className="text-slate-600 text-base leading-relaxed">
                Equipped with overhead hoists, rewinding ovens, and test benches
                for domestic and industrial motors and pumps.
              </p>
            </div>

            {/* Compact Info Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-5 border-y border-slate-200/80 text-sm">
              <div className="flex items-start gap-2.5">
                <MapPin
                  size={16}
                  className="text-[#0c2d51] shrink-0 mt-0.5"
                />
                <div>
                  <p className="font-medium text-slate-900">Address</p>
                  <p className="text-slate-500 text-xs mt-0.5 leading-relaxed">
                    Krishnan Koil Street, Mannady, Chennai - 600001
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Clock
                  size={16}
                  className="text-[#0c2d51] shrink-0 mt-0.5"
                />
                <div>
                  <p className="font-medium text-slate-900">Workshop Hours</p>
                  <p className="text-slate-500 text-xs mt-0.5 leading-relaxed">
                    Mon – Sat: 9:00 AM – 7:00 PM
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Phone
                  size={16}
                  className="text-[#0c2d51] shrink-0 mt-0.5"
                />
                <div>
                  <p className="font-medium text-slate-900">Emergency Call</p>
                  <a
                    href="tel:+919382222797"
                    className="text-slate-500 hover:text-[#0c2d51] text-xs mt-0.5 block transition-colors"
                  >
                    +91 93822 22797
                  </a>
                </div>
              </div>
            </div>

            {/* Clean Map Container */}
            <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-100 text-xs">
                <span className="font-medium text-slate-700">
                  Rassi &amp; Company, Mannady
                </span>
                <a
                  href="https://www.google.com/maps/search/?api=1&query=RASSI+%26+COMPANY+13.0983686,80.2898626"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-[#0c2d51] hover:underline"
                >
                  Open in Maps <ExternalLink size={12} />
                </a>
              </div>

              <div className="h-[340px] sm:h-[360px]">
                <Suspense fallback={<MapPlaceholder />}>
                  <iframe
                    src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3886.012904394334!2d80.28986257588818!3d13.09836861208491!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3a526f3f2b0e1b63%3A0xee436e2fd7334802!2sRASSI%20%26%20COMPANY!5e0!3m2!1sen!2sin!4v1795439408028!5m2!1sen!2sin"
                    width="100%"
                    height="100%"
                    style={{ border: 0 }}
                    allowFullScreen=""
                    loading="lazy"
                    referrerPolicy="strict-origin-when-cross-origin"
                    title="Rassi & Company Location"
                  />
                </Suspense>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default LocationSection;
