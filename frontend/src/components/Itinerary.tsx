import React, { useState } from 'react';
import { useTripStore } from '../store/useTripStore';

export const Itinerary = () => {
  const { itinerary, setItinerary } = useTripStore();
  const [activeDay, setActiveDay] = useState(1);
  const [constraint, setConstraint] = useState('');
  const [isRefining, setIsRefining] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  if (!itinerary) return null;

  const currentDay = itinerary.itinerary.find((d) => d.day === activeDay) || itinerary.itinerary[0];
  const summary = itinerary.trip_summary;

  const handleRefine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!constraint) return;
    setIsRefining(true);
    setStatusMessage('Connecting...');
    try {
      const response = await fetch((import.meta.env.VITE_API_URL || '/api') + '/trips/refine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trip_id: itinerary.trip_id,
          itinerary: itinerary.itinerary,
          constraint,
          weather: itinerary.itinerary.map((d) => d.weather).filter(Boolean)
        })
      });

      if (!response.ok) {
        throw new Error(`Refine request failed with ${response.status}`);
      }
      
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      if (!reader) {
        throw new Error('Streaming is not available in this browser.');
      }

      let buffer = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';
        
        for (const line of events) {
          if (line.startsWith('event: status')) {
            const dataStr = line.split('data: ')[1];
            if (dataStr) {
              const data = JSON.parse(dataStr);
              setStatusMessage(data.message);
            }
          } else if (line.startsWith('event: complete')) {
            const dataStr = line.split('data: ')[1];
            if (dataStr) {
              const newItinerary = JSON.parse(dataStr);
              // preserve the original id
              setItinerary({ ...newItinerary, trip_id: itinerary.trip_id });
              setConstraint('');
              setStatusMessage('');
            }
          } else if (line.startsWith('event: error')) {
            const dataStr = line.split('data: ')[1];
            if (dataStr) {
              const data = JSON.parse(dataStr);
              setStatusMessage(data.message);
            }
          }
        }
      }
    } catch (err) {
      console.error(err);
      setStatusMessage('Connection failed. Please try again.');
    } finally {
      setIsRefining(false);
      setTimeout(() => setStatusMessage(''), 3000);
    }
  };

  return (
    <div className="flex min-h-screen pt-20 relative z-10">
      {/* Sidebar */}
      <aside className="hidden lg:flex bg-surface-container/80 backdrop-blur-xl h-full w-80 rounded-r-xl border-r border-glass-border shadow-2xl fixed inset-y-0 left-0 flex-col p-6 mt-20">
        <div className="mb-10 text-left">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-xl bg-secondary-container flex items-center justify-center glow-cyan">
              <span className="material-symbols-outlined text-on-secondary-container">flight_takeoff</span>
            </div>
            <div>
              <h2 className="font-label-caps text-label-caps text-primary uppercase">Astra Travel</h2>
              <p className="font-headline-md text-lg text-secondary line-clamp-1">{summary.destination}</p>
            </div>
          </div>
          <div className="space-y-2 px-1">
            <p className="text-on-surface-variant text-sm font-medium">{summary.vibe} • ${summary.estimated_total_budget_usd} Budget</p>
            <div className="h-1.5 w-full bg-surface-variant rounded-full overflow-hidden">
              <div className="h-full w-3/4 bg-secondary glow-cyan"></div>
            </div>
          </div>
        </div>

        <nav className="space-y-2">
          <a className="flex items-center gap-4 px-4 py-3 text-on-surface-variant hover:text-on-surface hover:bg-white/5 transition-colors group" href="#">
            <span className="material-symbols-outlined">dashboard</span>
            <span className="font-body-base text-body-base">Overview</span>
          </a>
          <a className="flex items-center gap-4 px-4 py-3 bg-secondary-container/30 text-secondary rounded-lg font-bold transition-all" href="#">
            <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>event_note</span>
            <span className="font-body-base text-body-base">Itinerary</span>
          </a>
          <a className="flex items-center gap-4 px-4 py-3 text-on-surface-variant hover:text-on-surface hover:bg-white/5 transition-colors group" href="#">
            <span className="material-symbols-outlined">description</span>
            <span className="font-body-base text-body-base">Documents</span>
          </a>
          <a className="flex items-center gap-4 px-4 py-3 text-on-surface-variant hover:text-on-surface hover:bg-white/5 transition-colors group" href="#">
            <span className="material-symbols-outlined">payments</span>
            <span className="font-body-base text-body-base">Expenses</span>
          </a>
        </nav>

        <div className="mt-auto glass-card rounded-xl p-4">
          <h3 className="font-label-caps text-secondary mb-2">QUICK STATS</h3>
          <ul className="space-y-3 text-sm">
            <li className="flex justify-between">
              <span className="text-on-surface-variant">Duration</span>
              <span className="text-on-surface font-semibold">{summary.total_days} Days</span>
            </li>
            <li className="flex justify-between">
              <span className="text-on-surface-variant">Vibe</span>
              <span className="text-on-surface font-semibold">{summary.vibe}</span>
            </li>
            <li className="flex justify-between">
              <span className="text-on-surface-variant">Est. Budget</span>
              <span className="text-secondary font-bold">${summary.estimated_total_budget_usd}</span>
            </li>
          </ul>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 lg:ml-80 px-4 md:px-container-padding py-8 max-w-5xl mx-auto pb-32">
        {/* Horizontal Day Tabs */}
        <div role="tablist" aria-label="Day selector" className="flex gap-4 mb-8 overflow-x-auto pb-2 scrollbar-hide">
          {itinerary.itinerary.map((d) => (
            <button 
              key={d.day}
              role="tab"
              id={`day-tab-${d.day}`}
              aria-selected={activeDay === d.day}
              onClick={() => setActiveDay(d.day)}
              className={`flex-shrink-0 px-6 py-2 rounded-full border transition-all ${activeDay === d.day ? 'border-secondary text-secondary font-semibold glow-cyan bg-secondary/10' : 'border-transparent glass-card text-on-surface-variant hover:text-on-surface hover:border-white/20'}`}
            >
              Day {d.day}
            </button>
          ))}
        </div>

        {/* Weather Card */}
        {currentDay?.weather && (
          <div className="glass-card rounded-2xl p-6 mb-10 flex items-center justify-between border-l-4 border-l-secondary glow-cyan">
            <div className="flex items-center gap-6">
              <div className="relative">
                <span className="material-symbols-outlined text-5xl text-secondary" style={{ fontVariationSettings: "'FILL' 1" }}>
                  {currentDay.weather.is_severe ? 'thunderstorm' : currentDay.weather.temp_high_c > 25 ? 'light_mode' : 'partly_cloudy_day'}
                </span>
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-secondary rounded-full animate-pulse"></div>
              </div>
              <div>
                <p className="font-label-caps text-secondary mb-1">LOCAL WEATHER</p>
                <h2 className="font-headline-md text-3xl">{currentDay.weather.temp_high_c}°C</h2>
                <p className="text-on-surface-variant font-medium">{summary.destination}</p>
              </div>
            </div>
            <div className="text-right hidden sm:block">
              <p className="text-on-surface-variant text-sm">{currentDay.weather.condition}</p>
              <p className="text-secondary font-bold">H: {currentDay.weather.temp_high_c}° L: {currentDay.weather.temp_low_c}°</p>
            </div>
          </div>
        )}

        {/* Vertical Timeline Section */}
        <div className="space-y-12 relative before:absolute before:left-6 md:before:left-12 before:top-4 before:bottom-4 before:w-0.5 before:bg-gradient-to-b before:from-secondary before:via-primary before:to-transparent">
          {currentDay?.activities.map((act, idx) => {
            const isPrimary = idx % 2 === 1;
            const glowClass = isPrimary ? 'bg-primary glow-primary' : 'bg-secondary glow-cyan';
            const textClass = isPrimary ? 'text-primary' : 'text-secondary';
            const hoverClass = isPrimary ? 'group-hover:border-primary/40' : 'group-hover:border-secondary/40';

            return (
              <div key={idx} className="relative pl-16 md:pl-28">
                {/* Dot */}
                <div className={`absolute left-4 md:left-10 top-2 w-4 h-4 rounded-full ${glowClass} border-4 border-background z-10`}></div>
                
                {/* Time Label */}
                <div className={`absolute left-16 md:left-0 top-1.5 font-label-caps ${textClass} text-sm`}>{act.time}</div>
                
                <div className={`glass-card rounded-2xl p-card-padding transition-all group overflow-hidden relative ${hoverClass}`}>
                  <div className={`absolute top-0 right-0 w-32 h-32 rounded-full -mr-16 -mt-16 blur-3xl opacity-10 ${isPrimary ? 'bg-primary' : 'bg-secondary'}`}></div>
                  
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
                    <div>
                      <h3 className={`font-headline-md text-xl mb-2 text-on-surface transition-colors ${isPrimary ? 'group-hover:text-primary' : 'group-hover:text-secondary'}`}>
                        {act.activity}
                      </h3>
                      <div className="flex flex-wrap gap-2 mb-3">
                        <span className="px-3 py-1 bg-surface-variant text-on-surface-variant rounded-full text-xs font-semibold tracking-wide uppercase">
                          {act.indoor_outdoor}
                        </span>
                        {act.budget_tier && (
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold tracking-wide border ${isPrimary ? 'bg-primary/20 text-primary border-primary/30' : 'bg-secondary/20 text-secondary border-secondary/30'} uppercase`}>
                            {act.budget_tier}
                          </span>
                        )}
                        {act.tags?.map((tag: string, i: number) => (
                          <span key={i} className="px-3 py-1 bg-surface-variant text-on-surface-variant rounded-full text-xs font-semibold tracking-wide uppercase">
                            {tag}
                          </span>
                        ))}
                      </div>
                      <p className="text-on-surface-variant text-sm mb-2">{act.description}</p>
                      {act.reasoning && (
                         <p className="text-xs text-on-surface-variant/70 italic mt-2 border-l-2 border-white/10 pl-2">
                           "{act.reasoning}"
                         </p>
                      )}
                    </div>
                    
                    <div className="text-left md:text-right border-t md:border-t-0 md:border-l border-glass-border pt-4 md:pt-0 md:pl-6 min-w-[120px]">
                      <p className="font-display-lg text-2xl text-on-surface">${act.cost_estimate_usd}</p>
                      {act.booking_required && (
                        <p className={`text-xs ${textClass} font-bold tracking-widest uppercase mt-1`}>Booking Req</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* Refine Bar */}
      <div className="fixed bottom-[80px] md:bottom-6 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-2xl z-40">
        {statusMessage && (
          <div className="mb-2 text-center text-sm font-medium text-secondary animate-pulse glow-cyan">
            {statusMessage}
          </div>
        )}
        <form onSubmit={handleRefine} className="flex items-center gap-2 bg-surface/90 backdrop-blur-xl border border-glass-border p-2 rounded-2xl shadow-2xl">
          <input 
            id="refine-constraint-input"
            aria-label="Enter a dynamic constraint for real-time re-planning"
            type="text" 
            value={constraint}
            onChange={(e) => setConstraint(e.target.value)}
            placeholder="e.g. It started raining, what else can we do?" 
            disabled={isRefining}
            className="flex-1 bg-transparent border-none text-on-surface placeholder:text-on-surface-variant/50 focus:ring-0 focus:outline-none px-4 py-2 disabled:opacity-50"
          />
          <button id="refine-submit-btn" aria-label="Refine itinerary" type="submit" disabled={isRefining || !constraint} className="bg-secondary/20 hover:bg-secondary/30 text-secondary p-3 rounded-xl transition-all glow-cyan disabled:opacity-50 flex items-center justify-center">
            <span className={`material-symbols-outlined ${isRefining ? 'animate-spin' : ''}`} style={{ fontVariationSettings: "'FILL' 1" }}>
              {isRefining ? 'sync' : 'auto_awesome'}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
};
