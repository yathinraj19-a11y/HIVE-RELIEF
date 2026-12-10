import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { REGION_CONFIG } from '@/config/region';
import { renderSwarmMapOverlays } from '@/lib/mapOverlays';
import { useSwarmStore } from '@/store/useSwarmStore';
import type { LatLng, ThemeMode } from '@/types/swarm';

function createBaseTileLayer(theme: ThemeMode): L.TileLayer {
  return L.tileLayer(
    theme === 'dark' ? REGION_CONFIG.tileUrls.dark : REGION_CONFIG.tileUrls.light,
    { attribution: REGION_CONFIG.tileUrls.attribution, maxZoom: 19 }
  );
}

/**
 * Custom hook managing the Leaflet map instance, theme tile switching, resize observation,
 * accessible zoom labels, and live Swarm overlay synchronization.
 */
export function useLeafletMap(onMapClick?: (latlng: LatLng) => void) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileRef = useRef<L.TileLayer | null>(null);
  const layersRef = useRef<L.LayerGroup | null>(null);
  const clickCallbackRef = useRef(onMapClick);

  const theme = useSwarmStore((s) => s.theme);
  const initialThemeRef = useRef(theme);
  const hazards = useSwarmStore((s) => s.hazards);
  const vehicles = useSwarmStore((s) => s.vehicles);
  const facilities = useSwarmStore((s) => s.facilities);
  const sosRequests = useSwarmStore((s) => s.sosRequests);
  const orders = useSwarmStore((s) => s.orders);
  const tick = useSwarmStore((s) => s.tick);
  const layers = useSwarmStore((s) => s.layers);

  useEffect(() => {
    clickCallbackRef.current = onMapClick;
  }, [onMapClick]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: REGION_CONFIG.center,
      zoom: REGION_CONFIG.defaultZoom,
      zoomControl: true,
      attributionControl: true,
    });

    containerRef.current.querySelector('.leaflet-control-zoom-in')?.setAttribute('aria-label', 'Zoom in map');
    containerRef.current.querySelector('.leaflet-control-zoom-out')?.setAttribute('aria-label', 'Zoom out map');

    const tile = createBaseTileLayer(initialThemeRef.current).addTo(map);
    const group = L.layerGroup().addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      clickCallbackRef.current?.([
        Number(e.latlng.lat.toFixed(5)),
        Number(e.latlng.lng.toFixed(5)),
      ]);
    });

    mapRef.current = map;
    tileRef.current = tile;
    layersRef.current = group;

    const resizeObserver = new ResizeObserver(() => map.invalidateSize());
    resizeObserver.observe(containerRef.current);

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
      tileRef.current = null;
      layersRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    tileRef.current?.remove();
    tileRef.current = createBaseTileLayer(theme).addTo(map);
  }, [theme]);

  useEffect(() => {
    if (!layersRef.current) return;
    renderSwarmMapOverlays({
      group: layersRef.current,
      layers,
      hazards,
      orders,
      facilities,
      sosRequests,
      vehicles,
      tick,
    });
  }, [facilities, hazards, layers, orders, sosRequests, tick, vehicles]);

  return { containerRef };
}

