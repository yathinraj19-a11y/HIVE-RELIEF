'use client';

import { useLeafletMap } from '@/hooks/useLeafletMap';
import type { LatLng } from '@/types/swarm';

interface SwarmMapInnerProps {
  heightClass?: string;
  onMapClick?: (latlng: LatLng) => void;
}

/**
 * Client-only Leaflet map rendering live hazards, T+25m forecast cones,
 * blocked roads, planned relief routes, facilities, SOS pins, and animated vehicles.
 */
export default function SwarmMapInner({
  heightClass = 'h-[460px] lg:h-full',
  onMapClick,
}: SwarmMapInnerProps) {
  const { containerRef } = useLeafletMap(onMapClick);

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label="Interactive Disaster and Logistics Swarm Map"
      className={`w-full ${heightClass} rounded-xl overflow-hidden bg-slate-900 relative`}
    />
  );
}
