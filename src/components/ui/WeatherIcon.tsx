import React from 'react';
import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSun,
  Moon,
  Snowflake,
  Sun,
} from 'lucide-react';
import type { WeatherIconKind } from '../../lib/seasonalWeather';

export const WeatherIcon: React.FC<{
  kind: WeatherIconKind;
  size?: number;
  className?: string;
}> = ({ kind, size = 20, className }) => {
  switch (kind) {
    case 'sun':
      return <Sun size={size} className={className} />;
    case 'moon':
      return <Moon size={size} className={className} />;
    case 'cloud-sun':
      return <CloudSun size={size} className={className} />;
    case 'cloud':
      return <Cloud size={size} className={className} />;
    case 'fog':
      return <CloudFog size={size} className={className} />;
    case 'drizzle':
      return <CloudDrizzle size={size} className={className} />;
    case 'rain':
      return <CloudRain size={size} className={className} />;
    case 'snow':
      return <Snowflake size={size} className={className} />;
    case 'storm':
      return <CloudLightning size={size} className={className} />;
  }
};
