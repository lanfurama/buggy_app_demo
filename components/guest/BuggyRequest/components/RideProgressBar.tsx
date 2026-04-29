// Extracted from ActiveRideView.tsx — animated car-on-route + progress bar.
import React from 'react';

interface CarOnRouteProps { accentColor: string; position: number; }
interface ProgressBarProps { accentColor: string; percent: number; }

export const CarOnRoute: React.FC<CarOnRouteProps> = ({ accentColor, position }) => (
  <div className="px-3 pt-2.5 pb-1">
    <div className="relative h-9 flex items-center">
      {/* Track background */}
      <div
        className="absolute inset-x-3 top-1/2 -translate-y-1/2 h-1 rounded-full"
        style={{ background: `linear-gradient(to right, ${accentColor}25, ${accentColor}10)` }}
      />
      {/* Filled track */}
      <div
        className="absolute left-3 top-1/2 -translate-y-1/2 h-1 rounded-full transition-all duration-1000"
        style={{ width: `${position}%`, background: `linear-gradient(to right, ${accentColor}, ${accentColor}88)` }}
      />
      {/* Car icon */}
      <div
        className="absolute z-10 transition-all duration-1000"
        style={{ left: `calc(${position}% + 0.75rem - 14px)`, top: '50%', transform: 'translateY(-50%)' }}
      >
        <div
          className="p-1.5 rounded-xl"
          style={{
            background: `linear-gradient(135deg, ${accentColor}, ${accentColor}cc)`,
            border: '2.5px solid white',
            boxShadow: `0 2px 10px ${accentColor}55`,
          }}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2" />
            <circle cx="7" cy="17" r="2" />
            <path d="M9 17h6" />
            <circle cx="17" cy="17" r="2" />
          </svg>
        </div>
      </div>
    </div>
  </div>
);

export const ProgressBar: React.FC<ProgressBarProps> = ({ accentColor, percent }) => (
  <div className="px-3 pb-2">
    <div className="h-1.5 rounded-full overflow-hidden" style={{ background: `${accentColor}18` }}>
      <div
        className="h-full rounded-full transition-all duration-1000"
        style={{ width: `${percent}%`, background: `linear-gradient(to right, ${accentColor}, ${accentColor}bb)` }}
      />
    </div>
  </div>
);
