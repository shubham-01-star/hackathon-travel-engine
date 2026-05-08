import React, { useState } from 'react';
import { useTripStore } from '../store/useTripStore';
import { generateItinerary } from '../api/client';

export const Wizard = ({ onComplete }: { onComplete: () => void }) => {
  const { destination, days, budget, vibe, preferences, setDestination, setDays, setBudget, setVibe, togglePreference, setItinerary, setIsLoading, isLoading } = useTripStore();
  
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!destination.trim()) {
      setError("Please enter a destination");
      return;
    }
    setError(null);
    setIsLoading(true);
    try {
      const itineraryData = await generateItinerary({
        destination: destination.trim(),
        days: Math.min(Math.max(days, 1), 14),
        budget: Math.max(budget, 1),
        vibe,
        preferences,
      });
      setItinerary(itineraryData);
      onComplete();
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosErr = err as { response?: { data?: { error?: string } } };
        setError(axiosErr.response?.data?.error || 'Failed to generate itinerary');
      } else {
        setError('Failed to generate itinerary');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const vibes = [
    { name: 'Neon', icon: 'nightlife', colorClass: 'text-tertiary-fixed-dim' },
    { name: 'Future', icon: 'rocket_launch', colorClass: 'text-secondary' },
    { name: 'Zen', icon: 'water_drop', colorClass: 'text-primary' },
    { name: 'Elite', icon: 'diamond', colorClass: 'text-error' },
  ];

  const availablePreferences = ['FIRST CLASS', 'AI GUIDED', 'ZERO-G', 'OFF-GRID', 'LUXURY', 'LOCAL FOOD'];

  return (
    <div className="relative z-10 flex-grow flex items-center justify-center px-6 pt-24 pb-32">
      <div className="glass-card w-full max-w-lg p-card-padding rounded-[16px] shadow-2xl">
        <div className="mb-8">
          <h1 className="font-headline-md text-headline-md text-on-surface mb-2">Build Your Odyssey</h1>
          <p className="text-on-surface-variant text-sm opacity-80">Where does the future take you?</p>
        </div>
        
        {error && <div role="alert" aria-live="polite" className="mb-4 text-error text-sm">{error}</div>}
        
        <form className="space-y-6" onSubmit={handleSubmit}>
          {/* Destination */}
          <div className="space-y-2">
            <label htmlFor="destination-input" className="font-label-caps text-label-caps text-secondary">Destination</label>
            <div className="relative group">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant group-focus-within:text-secondary transition-colors">explore</span>
              <input 
                id="destination-input"
                aria-label="Travel destination"
                value={destination}
                onChange={e => setDestination(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-on-surface placeholder:text-on-surface-variant/40 focus:ring-2 focus:ring-secondary/50 focus:border-secondary transition-all outline-none" 
                placeholder="Mars Colony, Neo-Tokyo, etc." 
                type="text"
              />
            </div>
          </div>
          
          {/* Row: Days & Budget */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label htmlFor="days-input" className="font-label-caps text-label-caps text-secondary">Days</label>
              <div className="relative">
                <input 
                  id="days-input"
                  aria-label="Number of travel days"
                  value={days}
                    onChange={e => setDays(Math.min(Math.max(parseInt(e.target.value) || 1, 1), 14))}
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-on-surface placeholder:text-on-surface-variant/40 focus:ring-2 focus:ring-secondary/50 focus:border-secondary outline-none" 
                  placeholder="7" 
                  type="number"
                  min="1"
                  max="14"
                />
                <span className="material-symbols-outlined absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]">event</span>
              </div>
            </div>
            <div className="space-y-2">
              <label htmlFor="budget-input" className="font-label-caps text-label-caps text-secondary">Budget (k$)</label>
              <div className="relative">
                <input 
                  id="budget-input"
                  aria-label="Budget in thousands of USD"
                  value={budget}
                    onChange={e => setBudget(Math.max(parseInt(e.target.value) || 1, 1))}
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-on-surface placeholder:text-on-surface-variant/40 focus:ring-2 focus:ring-secondary/50 focus:border-secondary outline-none" 
                  placeholder="25" 
                  type="number"
                  min="1"
                />
                <span className="material-symbols-outlined absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]">payments</span>
              </div>
            </div>
          </div>
          
          {/* Vibe Selector */}
          <div className="space-y-2">
            <label className="font-label-caps text-label-caps text-secondary">Travel Vibe</label>
            <div role="group" aria-label="Travel vibe selector" className="grid grid-cols-4 gap-2">
              {vibes.map(v => {
                const isActive = vibe === v.name;
                return (
                  <button 
                    key={v.name}
                    id={`vibe-${v.name.toLowerCase()}`}
                    aria-pressed={isActive}
                    onClick={() => setVibe(v.name)}
                    className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-all border ${isActive ? 'bg-secondary/10 border-secondary active-glow' : 'bg-white/5 border-white/10 hover:border-secondary'} group`} 
                    type="button"
                  >
                    <span className={`material-symbols-outlined ${isActive ? v.colorClass : 'text-on-surface-variant group-hover:' + v.colorClass}`}>{v.icon}</span>
                    <span className={`text-[10px] font-label-caps uppercase ${isActive ? v.colorClass : 'text-on-surface-variant group-hover:text-on-surface'}`}>{v.name}</span>
                  </button>
                )
              })}
            </div>
          </div>
          
          {/* Preferences Tags */}
          <div className="space-y-3">
            <label className="font-label-caps text-label-caps text-secondary">Preferences</label>
            <div className="flex flex-wrap gap-2">
              {availablePreferences.map(pref => {
                const isActive = preferences.includes(pref);
                return (
                  <button
                    key={pref}
                    aria-pressed={isActive}
                    type="button"
                    onClick={() => togglePreference(pref)}
                    className={`px-3 py-1.5 border rounded-full text-[11px] font-label-caps cursor-pointer transition-colors ${isActive ? 'bg-secondary/20 border-secondary/50 text-secondary' : 'bg-white/10 border-white/20 text-on-surface-variant hover:bg-white/20'}`}
                  >
                    {pref}
                  </button>
                )
              })}
            </div>
          </div>
          
          {/* Action */}
          <button 
            id="generate-itinerary-btn"
            aria-label="Generate travel itinerary"
            disabled={isLoading}
            className="w-full mt-4 bg-gradient-to-r from-[#3b82f6] to-[#06b6d4] py-4 rounded-xl font-headline-md text-on-primary-container text-sm font-bold tracking-widest shadow-[0_8px_20px_-4px_rgba(76,215,246,0.5)] active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed" 
            type="submit"
          >
            {isLoading ? 'GENERATING...' : 'GENERATE ITINERARY'}
          </button>
        </form>
      </div>
    </div>
  );
};
