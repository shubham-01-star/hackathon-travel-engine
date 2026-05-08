import React from 'react';

export const Layout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="bg-surface font-body-base text-on-surface antialiased min-h-screen flex flex-col relative">
      {/* Background Image Overlay */}
      <div className="fixed inset-0 z-0 overflow-hidden">
        <img alt="Background" className="w-full h-full object-cover scale-110 filter brightness-50 contrast-125" src="https://lh3.googleusercontent.com/aida-public/AB6AXuALL7JrYcCkTAYj60VLYjbMYxLELSFhsQM-IwuhG24p3SHnVChyCisPJwiJBEqOt79cyOZYp0pDZ_ZN6VOPp4G3S0GgJM_ToxjechTvlycvvPBQ1ShSUXGPnUEfvEVW1WiCPXVVJ58hVMTwpPbAYJFrnz7FKh6t24h3f_hooaz8nOJbCs5MMUgZNgyvTaVxZ97NVUpAVOIqESj_VJGiSEmYZ5B-qPRZRJ20ayPI3jCN9JPbotDH6tDP99XMbszkECMw8vnkctD5emk"/>
        <div className="absolute inset-0 bg-gradient-to-b from-surface/40 via-transparent to-surface/80"></div>
      </div>
      
      {/* TopAppBar */}
      <header role="banner" aria-label="Main navigation" className="fixed top-0 left-0 w-full z-50 flex justify-between items-center px-6 py-4 bg-white/5 backdrop-blur-md border-b border-white/10 docked full-width top-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full overflow-hidden border border-white/20">
            <img alt="User Profile" className="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuDWCFbFlMsXyHayl_huOOGAcZ3ESlB9ePzPYsMJ5w9N8Ungv8P-UuoL6FAsVOjjbltnKMofvBDQopwUPiBFi7DRk8oHKcNLrtyDh6i4W7tqFpD1Lxmi2G1j0FrWAaM27PV4gKGxWylWknWqrROt1wZXUflb8auWkx9k9q-T1_Al448VU3PJNRXhp6x4dzh8M_OH8fM0AKL8J9OIObDTZlmZc7sLNljrzrPaaXub-dRcGG2XPF-u7dd_ylHElfadZ2Rp9hUCd7bkpWk"/>
          </div>
          <span className="font-display-lg text-headline-md tracking-widest text-secondary uppercase hidden sm:inline">ASTRA TRAVEL</span>
        </div>
        <button className="text-on-surface-variant hover:text-primary transition-colors flex items-center justify-center p-2 rounded-full">
          <span className="material-symbols-outlined text-secondary">notifications</span>
        </button>
      </header>

      {/* Main Content */}
      <main id="main-content" role="main" aria-label="Trip planning content">
        {children}
      </main>

      {/* BottomNavBar */}
      <nav role="navigation" aria-label="Bottom navigation" className="md:hidden fixed bottom-0 left-0 w-full z-50 flex justify-around items-center px-4 pb-6 pt-3 bg-white/5 backdrop-blur-xl border-t border-white/10 docked full-width bottom-0 rounded-t-xl shadow-[0_-8px_30px_rgb(0,0,0,0.12)]">
        <a className="flex flex-col items-center justify-center text-on-surface-variant opacity-60 hover:opacity-100 transition-opacity" href="#">
          <span className="material-symbols-outlined">explore</span>
          <span className="font-label-caps text-label-caps mt-1">Explore</span>
        </a>
        <a className="flex flex-col items-center justify-center text-on-surface-variant opacity-60 hover:opacity-100 transition-opacity" href="#">
          <span className="material-symbols-outlined">flight_takeoff</span>
          <span className="font-label-caps text-label-caps mt-1">Trips</span>
        </a>
        <a className="flex flex-col items-center justify-center text-secondary drop-shadow-[0_0_8px_rgba(76,215,246,0.5)] scale-110 duration-300 ease-out" href="#">
          <span className="material-symbols-outlined text-[32px]" style={{ fontVariationSettings: "'FILL' 1" }}>add_circle</span>
          <span className="font-label-caps text-label-caps mt-1">Plan</span>
        </a>
        <a className="flex flex-col items-center justify-center text-on-surface-variant opacity-60 hover:opacity-100 transition-opacity" href="#">
          <span className="material-symbols-outlined">nightlife</span>
          <span className="font-label-caps text-label-caps mt-1">Lounge</span>
        </a>
        <a className="flex flex-col items-center justify-center text-on-surface-variant opacity-60 hover:opacity-100 transition-opacity" href="#">
          <span className="material-symbols-outlined">person</span>
          <span className="font-label-caps text-label-caps mt-1">Profile</span>
        </a>
      </nav>
    </div>
  );
};
