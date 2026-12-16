import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin } from 'lucide-react';
import logo from '../../assets/logo.svg';

const Footer = () => {
  return (
    <footer className="bg-white text-slate-600 border-t border-slate-200">
      <div className="max-w-6xl mx-auto px-5 sm:px-6 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          {/* Brand */}
          <div className="md:col-span-5">
            <Link to="/" className="inline-flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-lg bg-slate-50 border border-slate-200 p-1.5 flex items-center justify-center">
                <img
                  src={logo}
                  alt="Rassi & Company"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-900 leading-tight">
                  Rassi &amp; Company
                </h3>
                <p className="text-xs text-slate-500">
                  Motor Service Center · Est. 2003
                </p>
              </div>
            </Link>
            <p className="text-sm text-slate-500 leading-relaxed max-w-sm">
              Over 20 years of trusted pump and motor repair in Chennai.
              Specialists in Borewell, Dewatering, Sewage, and Pressure Pumps
              with precision rewinding and genuine OEM spares.
            </p>
          </div>

          {/* Navigation */}
          <div className="md:col-span-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900 mb-4">
              Links
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  to="/login"
                  className="hover:text-[#0c2d51] transition-colors"
                >
                  Portal Login
                </Link>
              </li>
              <li>
                <Link
                  to="/buy"
                  className="hover:text-[#0c2d51] transition-colors"
                >
                  Buy Pumps &amp; Equipment
                </Link>
              </li>
              <li>
                <a
                  href="/#services"
                  className="hover:text-[#0c2d51] transition-colors"
                >
                  Services
                </a>
              </li>
              <li>
                <a
                  href="/#pickup-form"
                  className="hover:text-[#0c2d51] transition-colors"
                >
                  Schedule a Pickup
                </a>
              </li>
              <li>
                <a
                  href="/#location"
                  className="hover:text-[#0c2d51] transition-colors"
                >
                  Mannady Workshop
                </a>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div className="md:col-span-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900 mb-4">
              Contact
            </h4>
            <div className="space-y-3 text-sm">
              <p className="flex items-start gap-2.5">
                <MapPin size={16} className="text-slate-400 shrink-0 mt-0.5" />
                <span>Krishnan Koil Street, Mannady, Chennai - 600001</span>
              </p>
              <a
                href="tel:+919382222797"
                className="flex items-center gap-2.5 hover:text-[#0c2d51] transition-colors"
              >
                <Phone size={16} className="text-slate-400 shrink-0" />
                +91 93822 22797
              </a>
              <a
                href="mailto:rassiksb2007@gmail.com"
                className="flex items-center gap-2.5 hover:text-[#0c2d51] transition-colors"
              >
                <Mail size={16} className="text-slate-400 shrink-0" />
                rassiksb2007@gmail.com
              </a>
            </div>

            <p className="mt-5 pt-4 border-t border-slate-100 text-xs text-slate-500 leading-relaxed">
              <span className="font-medium text-slate-700">Hiring:</span>{' '}
              Skilled Motor Winders &amp; Pump Technicians. Call or visit our
              Mannady workshop to apply.
            </p>
          </div>
        </div>

        <div className="border-t border-slate-200/80 mt-12 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <span>
            © {new Date().getFullYear()} Rassi &amp; Company. All rights reserved.
          </span>
          <span>Motor Service Center · Chennai</span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
