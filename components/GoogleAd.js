'use client';
import { useEffect } from 'react';

const GoogleAd = ({ slotId, className, format = "auto" }) => {
  useEffect(() => {
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch (e) {
      console.error("AdSense error", e);
    }
  }, []);

  return (
    // This is the Safe Container
    <div className={`flex justify-center items-center relative overflow-hidden bg-gray-50 border border-gray-200 rounded-lg ${className}`}>
      
      {/* Label: Shown behind ad or before ad loads */}
      <span className="absolute text-[10px] text-gray-400 uppercase tracking-widest font-semibold z-0 pointer-events-none">
        Advertisement
      </span>

      {/* The Actual Ad Script */}
      <div className="z-10 w-full h-full">
        <ins
          className="adsbygoogle"
          style={{ display: "block", width: '100%', height: '100%' }}
          data-ad-client="ca-pub-YOUR_PUBLISHER_ID_HERE" // REPLACE THIS ONCE
          data-ad-slot={slotId}
          data-ad-format={format}
          data-full-width-responsive="true"
        ></ins>
      </div>
    </div>
  );
};

export default GoogleAd;