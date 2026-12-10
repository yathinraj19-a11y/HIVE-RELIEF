import { LatLng } from '@/types/swarm';

export interface RegionConfig {
  id: string;
  name: string;
  subtitle: string;
  center: LatLng;
  defaultZoom: number;
  bounds: {
    minLat: number;
    maxLat: number;
    minLng: number;
    maxLng: number;
  };
  openMeteoParams: {
    latitude: number;
    longitude: number;
  };
  tileUrls: {
    dark: string;
    light: string;
    attribution: string;
  };
}

/**
 * Single configurable default map region.
 * Change this file to deploy HIVE RELIEF to any metropolitan or coastal corridor.
 */
export const REGION_CONFIG: RegionConfig = {
  id: 'blr-cauvery-corridor',
  name: 'Bengaluru Metro & Vrishabhavathi Basin',
  subtitle: 'Sector 4 Emergency Logistics Grid • 1,240 km² Coverage',
  center: [12.9716, 77.5946],
  defaultZoom: 12,
  bounds: {
    minLat: 12.84,
    maxLat: 13.10,
    minLng: 77.45,
    maxLng: 77.75,
  },
  openMeteoParams: {
    latitude: 12.9716,
    longitude: 77.5946,
  },
  tileUrls: {
    dark: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    light: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
  },
};

