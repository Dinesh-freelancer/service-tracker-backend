import React from 'react';
import Navbar from '../components/layout/Navbar';
import HeroSection from '../components/landing/HeroSection';
import ServicesGrid from '../components/landing/ServicesGrid';
import LocationSection from '../components/landing/LocationSection';
import WhatsAppButton from '../components/landing/WhatsAppButton';
import Footer from '../components/layout/Footer';
import SEOHead from '../components/seo/SEOHead';

const LandingPage = () => {
  return (
    <div className="min-h-screen bg-[#FAFAFA] text-slate-900 selection:bg-[#0c2d51]/15 selection:text-[#0c2d51]">
      <SEOHead />
      <Navbar />
      <main>
        <HeroSection />
        <ServicesGrid />
        <LocationSection />
      </main>
      <Footer />
      <WhatsAppButton />
    </div>
  );
};

export default LandingPage;
