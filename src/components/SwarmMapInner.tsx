'use client';

import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { REGION_CONFIG } from '@/config/region';
import { getBlockedRoadSegments } from '@/lib/routing';
import { useSwarmStore } from '@/store/useSwarmStore';
import { DisasterType, LatLng, VehicleType } from '@/types/swarm';

interface SwarmMapInnerProps {
  heightClass?: string;
  onMapClick?: (latlng: LatLng) => void;
  interactiveClickHint?: string;
}

function hazardColor(type: DisasterType): string {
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

function vehicleColor(type: VehicleType, status: string): string {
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

function vehicleTag(type: VehicleType): string {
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

export default function SwarmMapInner({
  heightClass = 'h-[460px] lg:h-full',
  onMapClick,
}: SwarmMapInnerProps) {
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

  // Initialize map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: REGION_CONFIG.center,
      zoom: REGION_CONFIG.defaultZoom,
      zoomControl: true,
      attributionControl: true,
    });

    const tile = L.tileLayer(
      initialThemeRef.current === 'dark' ? REGION_CONFIG.tileUrls.dark : REGION_CONFIG.tileUrls.light,
      {
        attribution: REGION_CONFIG.tileUrls.attribution,
        maxZoom: 19,
      }
    ).addTo(map);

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

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    resizeObserver.observe(containerRef.current);

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
      tileRef.current = null;
      layersRef.current = null;
    };
  }, []);

  // Update tile layer when theme changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileRef.current) {
      tileRef.current.remove();
    }
    tileRef.current = L.tileLayer(
      theme === 'dark' ? REGION_CONFIG.tileUrls.dark : REGION_CONFIG.tileUrls.light,
      {
        attribution: REGION_CONFIG.tileUrls.attribution,
        maxZoom: 19,
      }
    ).addTo(map);
  }, [theme]);

  // Render operational overlays
  useEffect(() => {
    const group = layersRef.current;
    if (!group) return;
    group.clearLayers();

    // 1. Hazards + T+25min Projection Cones
    if (layers.hazards) {
      hazards.forEach((h) => {
        if (!h.active) return;
        const color = hazardColor(h.type);

        L.polygon(h.projectedVertices, {
          color,
          weight: 1.5,
          dashArray: '5, 6',
          fillColor: color,
          fillOpacity: 0.08,
        })
          .bindTooltip(`${h.name} (T+25m Forecast)`)
          .addTo(group);

        L.polygon(h.vertices, {
          color,
          weight: 2,
          fillColor: color,
          fillOpacity: 0.28,
        })
          .bindPopup(
            `<strong>${h.name}</strong><br/>Type: ${h.type.toUpperCase()}<br/>Severity: ${Math.round(h.severity * 100)}%<br/>Radius: ${h.radiusKm.toFixed(2)} km`
          )
          .addTo(group);
      });
    }

    // 2. Blocked Roads
    if (layers.blockedRoads) {
      const blocked = getBlockedRoadSegments(hazards);
      blocked.forEach((seg) => {
        L.polyline(seg.coords, {
          color: '#f43f5e',
          weight: 4,
          dashArray: '6, 8',
          opacity: 0.85,
        })
          .bindTooltip(`Blocked Corridor (${seg.hazardName})`)
          .addTo(group);
      });
    }

    // 3. Planned Routes
    if (layers.routes) {
      orders
        .filter((o) => o.status === 'in_transit' || o.status === 'pending_approval')
        .forEach((o) => {
          const isPending = o.status === 'pending_approval';
          L.polyline(o.route.coordinates, {
            color: isPending ? '#f59e0b' : '#ec4899',
            weight: isPending ? 3 : 4,
            dashArray: isPending ? '6, 6' : undefined,
            opacity: 0.9,
          })
            .bindPopup(
              `<strong>${o.id}</strong> (${o.vehicleCallsign})<br/>${o.fromFacilityName} → ${o.toLabel}<br/>ETA: ${o.route.durationMin}m | Risk: ${o.riskScore.toFixed(2)}`
            )
            .addTo(group);
        });
    }

    // 4. Depots, Warehouses, Hospitals & Shelters
    facilities.forEach((f) => {
      const isShelter = f.kind === 'shelter';
      if (isShelter && !layers.shelters) return;
      if (!isShelter && !layers.depots) return;

      const bg = !f.operational
        ? '#64748b'
        : f.kind === 'hospital'
          ? '#ef4444'
          : f.kind === 'shelter'
            ? '#f59e0b'
            : '#10b981';

      const letter =
        f.kind === 'hospital' ? 'H' : f.kind === 'shelter' ? 'S' : 'D';

      const icon = L.divIcon({
        className: 'hive-fac-icon',
        html: `<div style="width:24px;height:24px;border-radius:7px;background:${bg};color:white;font-weight:800;font-size:11px;display:flex;align-items:center;justify-content:center;border:2px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.45);opacity:${f.operational ? 1 : 0.5};">${letter}</div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });

      L.marker([f.lat, f.lng], { icon })
        .bindPopup(
          `<strong>${f.name}</strong><br/>Type: ${f.kind.toUpperCase()} ${f.operational ? '' : '(OFFLINE)'}<br/>Water: ${Math.round(f.stock.water)} | Food: ${Math.round(f.stock.food)} | Med: ${Math.round(f.stock.medicine)}`
        )
        .addTo(group);
    });

    // 5. SOS Pins (color by urgency)
    if (layers.sos) {
      sosRequests
        .filter((s) => s.createdTick <= tick && s.status !== 'fulfilled')
        .forEach((s) => {
          const color =
            s.urgencyScore >= 75
              ? '#f43f5e'
              : s.urgencyScore >= 55
                ? '#f59e0b'
                : '#38bdf8';

          L.circleMarker([s.lat, s.lng], {
            radius: s.urgencyScore >= 75 ? 8 : 6,
            color: '#ffffff',
            weight: 1.5,
            fillColor: color,
            fillOpacity: 0.92,
          })
            .bindPopup(
              `<strong>${s.id} • ${s.category.toUpperCase()}</strong><br/>${s.citizenName} (${s.peopleCount} people)<br/>Urgency: <strong>${s.urgencyScore}/100</strong><br/>Status: ${s.status.replace('_', ' ')}`
            )
            .addTo(group);
        });
    }

    // 6. Animated Vehicles
    if (layers.vehicles) {
      vehicles.forEach((v) => {
        const bg = vehicleColor(v.type, v.status);
        const activeRing = v.status === 'en_route' ? 'box-shadow:0 0 0 4px rgba(236,72,153,0.35),0 2px 8px rgba(0,0,0,0.5);' : 'box-shadow:0 2px 6px rgba(0,0,0,0.45);';
        const icon = L.divIcon({
          className: 'hive-veh-icon',
          html: `<div style="width:22px;height:22px;border-radius:999px;background:${bg};color:white;font-weight:800;font-size:10px;display:flex;align-items:center;justify-content:center;border:2px solid #fff;${activeRing}">${vehicleTag(v.type)}</div>`,
          iconSize: [22, 22],
          iconAnchor: [11, 11],
        });

        L.marker([v.lat, v.lng], { icon })
          .bindPopup(
            `<strong>${v.callsign}</strong> (${v.type.toUpperCase()})<br/>Driver: ${v.driverName}<br/>Status: ${v.status.replace('_', ' ')} | Fuel: ${Math.round(v.fuelPct)}%${v.etaMinutes ? `<br/>ETA: ${v.etaMinutes} min` : ''}`
          )
          .addTo(group);
      });
    }
  }, [facilities, hazards, layers, orders, sosRequests, tick, vehicles]);

  return (
    <div
      ref={containerRef}
      className={`w-full ${heightClass} rounded-xl overflow-hidden bg-slate-900 relative`}
      aria-label="Interactive Disaster & Logistics Swarm Map"
    />
  );
}

