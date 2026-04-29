import React from 'react';
import { Sun, Cloud, CloudRain, CloudSnow, CloudLightning, Wind, Droplets, Thermometer } from 'lucide-react';

const WEATHER_ICONS: Record<string, React.ElementType> = {
  sunny: Sun, clear: Sun,
  cloudy: Cloud, overcast: Cloud, partly_cloudy: Cloud,
  rain: CloudRain, rainy: CloudRain, drizzle: CloudRain, shower: CloudRain,
  snow: CloudSnow, snowy: CloudSnow,
  storm: CloudLightning, thunder: CloudLightning, thunderstorm: CloudLightning,
  windy: Wind,
};

function getWeatherIcon(condition: string): React.ElementType {
  const key = condition.toLowerCase().replace(/[\s-]/g, '_');
  return WEATHER_ICONS[key] || Sun;
}

interface WeatherDay {
  day?: string;
  condition?: string;
  temp?: number | string;
  high?: number | string;
  low?: number | string;
  humidity?: number | string;
  wind?: string;
}

export const WeatherBlock: React.FC<{
  title?: string;
  location?: string;
  current?: WeatherDay;
  forecast?: WeatherDay[];
}> = ({ title, location, current, forecast }) => {
  if (!current && !forecast?.length) return null;

  return (
    <div className="space-y-2">
      {title && <p className="text-[11px] font-black text-emerald-700 uppercase tracking-wider">{title}</p>}

      {/* Current weather */}
      {current && (
        <div className="bg-gradient-to-br from-blue-50 to-sky-50 rounded-xl border border-blue-100 p-3">
          <div className="flex items-center gap-3">
            {React.createElement(getWeatherIcon(current.condition || 'sunny'), {
              size: 32, className: 'text-amber-500 flex-shrink-0',
            })}
            <div className="flex-1">
              {location && <p className="text-[10px] font-bold text-blue-600">{location}</p>}
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-black text-gray-900">{current.temp || current.high}°</span>
                <span className="text-[12px] font-bold text-gray-500 capitalize">{current.condition}</span>
              </div>
              <div className="flex gap-3 mt-1">
                {current.humidity && (
                  <span className="flex items-center gap-0.5 text-[10px] font-bold text-blue-500">
                    <Droplets size={10} /> {current.humidity}%
                  </span>
                )}
                {current.wind && (
                  <span className="flex items-center gap-0.5 text-[10px] font-bold text-gray-500">
                    <Wind size={10} /> {current.wind}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Forecast */}
      {forecast && forecast.length > 0 && (
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
          {forecast.slice(0, 7).map((day, i) => {
            const Icon = getWeatherIcon(day.condition || 'sunny');
            return (
              <div key={i} className="flex-shrink-0 w-[72px] bg-white rounded-xl border border-gray-100 p-2 text-center">
                <p className="text-[10px] font-black text-gray-500 uppercase">{day.day}</p>
                <Icon size={20} className="text-amber-500 mx-auto my-1" />
                <div className="flex justify-center gap-1 text-[11px]">
                  <span className="font-black text-gray-900">{day.high}°</span>
                  {day.low && <span className="font-bold text-gray-400">{day.low}°</span>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
