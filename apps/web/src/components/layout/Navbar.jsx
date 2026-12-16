import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, ArrowRight } from 'lucide-react';
import logo from '../../assets/logo.svg';

const Navbar = () => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const isLanding = location.pathname === '/';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navLinks = [
    { label: 'Services', href: isLanding ? '#services' : '/#services' },
    { label: 'Pickup', href: isLanding ? '#pickup-form' : '/#pickup-form' },
    { label: 'Workshop', href: isLanding ? '#location' : '/#location' },
  ];

  return (
    <header
      className={`fixed top-0 left-0 w-full z-40 transition-all duration-200 ${
        scrolled || !isLanding
          ? 'bg-white/95 backdrop-blur-md border-b border-slate-200/80 py-3'
          : 'bg-[#FAFAFA]/85 backdrop-blur-md border-b border-transparent py-4'
      }`}
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-6 flex justify-between items-center">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-3 group">
          <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-white border border-slate-200 p-1.5 group-hover:border-slate-300 transition-colors">
            <img
              src={logo}
              alt="Rassi & Company Logo"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="flex flex-col">
            <span className="text-slate-900 font-semibold text-base sm:text-lg leading-tight tracking-tight">
              Rassi &amp; Company
            </span>
            <span className="text-[11px] text-slate-500 tracking-wide hidden sm:block">
              Motor Service Center · Est. 2003
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map((item) => (
            <a
              key={item.label}
              href={item.href}
              className="text-sm font-medium text-slate-600 hover:text-slate-900 px-3 py-2 rounded-lg hover:bg-slate-100/80 transition-colors"
            >
              {item.label}
            </a>
          ))}

          <div className="h-4 w-px bg-slate-200 mx-2" />

          <Link
            to="/buy"
            className="text-sm font-medium text-slate-700 hover:text-slate-900 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors"
          >
            Buy Pumps
          </Link>

          <Link
            to="/login"
            className="ml-1.5 inline-flex items-center gap-1.5 text-sm font-medium text-white bg-[#0c2d51] hover:bg-[#133b68] px-4 py-2 rounded-lg transition-colors"
          >
            Portal Login
            <ArrowRight size={14} />
          </Link>
        </nav>

        {/* Mobile Toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden p-2 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="md:hidden bg-white border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-5 py-4 flex flex-col gap-1.5">
            {navLinks.map((item) => (
              <a
                key={item.label}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="text-slate-700 hover:text-slate-900 font-medium py-2.5 px-3 rounded-lg hover:bg-slate-50 transition-colors"
              >
                {item.label}
              </a>
            ))}
            <div className="h-px bg-slate-200 my-1.5" />
            <Link
              to="/buy"
              onClick={() => setMobileOpen(false)}
              className="text-center text-sm font-medium text-slate-800 py-2.5 px-4 rounded-lg border border-slate-200 bg-white hover:bg-slate-50"
            >
              Buy Pumps
            </Link>
            <Link
              to="/login"
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center justify-center gap-1.5 text-sm font-medium text-white bg-[#0c2d51] hover:bg-[#133b68] py-2.5 px-4 rounded-lg"
            >
              Portal Login
              <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
