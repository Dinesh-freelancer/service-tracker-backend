import React from 'react';
import { Helmet } from 'react-helmet-async';

const SEOHead = () => {
  const schema = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "name": "Rassi & Company",
    "description": "Motor Service Center in Chennai with over 20 years of experience in pump and motor repair.",
    "address": {
      "@type": "PostalAddress",
      "streetAddress": "Krishnan Koil Street, Mannady",
    "addressLocality": "Chennai",
    "postalCode": "600001",
      "addressRegion": "TN",
      "addressCountry": "IN"
    },
    "openingHours": "Mo-Sa 09:00-18:00",
    "telephone": "+919382222797",
    "priceRange": "$$"
  };

  return (
    <Helmet>
      <title>Rassi & Company | Expert Pump Repair Services Chennai</title>
      <meta name="description" content="Over 20 years of trust. Specialists in Borewell, Dewatering, Sewage, and Pressure Pumps in Chennai." />
      <script type="application/ld+json">
        {JSON.stringify(schema)}
      </script>
    </Helmet>
  );
};

export default SEOHead;
