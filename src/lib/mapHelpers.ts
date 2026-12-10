import type { DisasterType, VehicleType } from '@/types/swarm';

/**
 * Returns the map polygon stroke/fill color for a given disaster type.
 * @param type Active hazard disaster category.
 * @returns Hex color code.
 */
export function getHazardColor(type: DisasterType): string {
  switch (type) {
    case 'flood':
    case 'monsoon':
      return '#06b6d4';
    case 'cyclone':
      return '#a855f7';
    case 'earthquake':
      return '#f59e0b';
    case 'wildfire':
      return '#f43f5e';
  }
}

/**
 * Returns the marker badge color for a vehicle based on type and operational status.
 * @param type Vehicle modality (truck, van, boat, drone).
 * @param status Current dispatch status.
 * @returns Hex color code.
 */
export function getVehicleColor(type: VehicleType, status: string): string {
  if (status === 'blocked') return '#f43f5e';
  if (status === 'en_route') return '#ec4899';
  switch (type) {
    case 'truck':
      return '#3b82f6';
    case 'van':
      return '#10b981';
    case 'boat':
      return '#06b6d4';
    case 'drone':
      return '#f59e0b';
  }
}

/**
 * Returns a compact single-letter marker symbol for vehicle icons.
 * @param type Vehicle modality.
 * @returns Single-letter code (`T`, `V`, `B`, `D`).
 */
export function getVehicleTag(type: VehicleType): string {
  switch (type) {
    case 'truck':
      return 'T';
    case 'van':
      return 'V';
    case 'boat':
      return 'B';
    case 'drone':
      return 'D';
  }
}

