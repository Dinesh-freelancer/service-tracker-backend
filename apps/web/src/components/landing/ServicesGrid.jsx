import React from 'react';
import { Settings, Droplets, Activity, Wind, ArrowUpRight } from 'lucide-react';

const services = [
  {
    title: 'Borewell Pumps',
    tag: 'Submersible & Openwell',
    description:
      'Complete submersible motor rewinding, bush and thrust bearing replacement, and impeller overhaul for domestic and industrial borewells.',
    icon: Droplets,
    highlights: ['Copper Stator Rewinding', 'Water-Sealed Bearings'],
  },
  {
    title: 'Dewatering Pumps',
    tag: 'Heavy-Duty Site Use',
    description:
      'High-capacity slurry and dewatering pump restoration built for construction sites, quarries, and rapid flood control.',
    icon: Wind,
    highlights: ['Wear-Plate & Impeller Rebuild', 'Rapid Site Turnaround'],
  },
  {
    title: 'Sewage Pumps',
    tag: 'Waste & Cutter Systems',
    description:
      'Specialized maintenance for cutter, non-clog sewage, and effluent handling systems with heavy-duty mechanical seals.',
    icon: Settings,
    highlights: ['Dual Mechanical Seals', 'Cutter & Volute Balancing'],
  },
  {
    title: 'Pressure Pumps',
    tag: 'Hydro-Pneumatic Boosters',
    description:
      'Multi-stage booster systems, VFD panels, and pressure vessel calibration for high-rise apartments and industrial lines.',
    icon: Activity,
    highlights: ['Multi-Stage Impellers', 'Pressure Switch & VFD Check'],
  },
];

const brands = [
  'Kirloskar',
  'Texmo',
  'Crompton',
  'Grundfos',
  'KSB',
  'C.R.I. Pumps',
  'Lubi',
  'Wilo',
];

const ServicesGrid = () => {
  return (
    <section
      id="services"
      className="bg-white border-y border-slate-200/80 py-20 sm:py-24"
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-6">
        {/* Heading */}
        <div className="max-w-2xl mb-12 sm:mb-14">
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#0c2d51] mb-3">
            Services
          </p>
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 mb-3">
            Core Service Expertise
          </h2>
          <p className="text-slate-600 text-base">
            Precision diagnostics, rewinding, and overhaul for major industrial
            and domestic pump categories.
          </p>
        </div>

        {/* Hairline 4-Column Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200/80 border border-slate-200/80 rounded-2xl overflow-hidden">
          {services.map((service) => {
            const Icon = service.icon;
            return (
              <div
                key={service.title}
                className="bg-white p-6 sm:p-7 flex flex-col justify-between hover:bg-slate-50/70 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-6">
                    <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200/80 flex items-center justify-center text-[#0c2d51]">
                      <Icon size={20} strokeWidth={1.75} />
                    </div>
                    <span className="text-[11px] text-slate-500 font-medium">
                      {service.tag}
                    </span>
                  </div>

                  <h3 className="text-lg font-semibold text-slate-900 mb-2">
                    {service.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-5">
                    {service.description}
                  </p>

                  <ul className="space-y-1.5 mb-7">
                    {service.highlights.map((hl) => (
                      <li
                        key={hl}
                        className="flex items-center gap-2 text-xs text-slate-500"
                      >
                        <span className="w-1 h-1 rounded-full bg-slate-400 shrink-0" />
                        <span>{hl}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <a
                  href="#pickup-form"
                  className="inline-flex items-center gap-1 text-sm font-medium text-[#0c2d51] hover:text-[#133b68] transition-colors group"
                >
                  <span>Book service</span>
                  <ArrowUpRight
                    size={15}
                    className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  />
                </a>
              </div>
            );
          })}
        </div>

        {/* Static Understated Brands Row */}
        <div className="mt-14 pt-10 border-t border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400 shrink-0">
            Brands We Service
          </p>
          <div className="flex flex-wrap items-center gap-x-7 gap-y-2.5">
            {brands.map((brand) => (
              <span
                key={brand}
                className="text-sm sm:text-base font-semibold tracking-tight text-slate-500"
              >
                {brand}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default ServicesGrid;
