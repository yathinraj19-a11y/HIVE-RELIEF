'use client';

import dynamic from 'next/dynamic';
import type { LatLng } from '@/types/swarm';

const SwarmMapInner = dynamic(() => import('./SwarmMapInner'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[460px] lg:h-full rounded-xl bg-slate-900/80 border border-slate-800 animate-pulse flex items-center justify-center text-xs text-slate-400">
      Initializing Geospatial Swarm Grid...
    </div>
  ),
});

/**
 * SSR-safe dynamic wrapper for the interactive Leaflet `SwarmMapInner` component.
 */
export function SwarmMap(props: {
  heightClass?: string;
  onMapClick?: (latlng: LatLng) => void;
}) {
  return <SwarmMapInner {...props} />;
}

