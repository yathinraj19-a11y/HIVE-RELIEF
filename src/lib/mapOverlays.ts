import L from 'leaflet';
import { getHazardColor, getVehicleColor, getVehicleTag } from '@/lib/mapHelpers';
import { getBlockedRoadSegments } from '@/lib/routing';
import { Facility, HazardPolygon, MapLayerVisibility, ReliefOrder, SOSRequest, Vehicle } from '@/types/swarm';

/**
 * Renders hazards, blocked roads, planned routes, facilities, SOS beacons, and animated vehicles
 * onto a Leaflet `LayerGroup`.
 */
export function renderSwarmMapOverlays(params: {
  group: L.LayerGroup;
  layers: MapLayerVisibility;
  hazards: HazardPolygon[];
  orders: ReliefOrder[];
  facilities: Facility[];
  sosRequests: SOSRequest[];
  vehicles: Vehicle[];
  tick: number;
}): void {
  const { group, layers, hazards, orders, facilities, sosRequests, vehicles, tick } = params;
  group.clearLayers();

  if (layers.hazards) {
    hazards.forEach((h) => {
      if (!h.active) return;
      const color = getHazardColor(h.type);
      L.polygon(h.projectedVertices, { color, weight: 1.5, dashArray: '5, 6', fillColor: color, fillOpacity: 0.08 })
        .bindTooltip(`${h.name} (T+25m Forecast)`)
        .addTo(group);
      L.polygon(h.vertices, { color, weight: 2, fillColor: color, fillOpacity: 0.28 })
        .bindPopup(`<strong>${h.name}</strong><br/>Type: ${h.type.toUpperCase()}<br/>Severity: ${Math.round(h.severity * 100)}%<br/>Radius: ${h.radiusKm.toFixed(2)} km`)
        .addTo(group);
    });
  }

  if (layers.blockedRoads) {
    getBlockedRoadSegments(hazards).forEach((seg) => {
      L.polyline(seg.coords, { color: '#f43f5e', weight: 4, dashArray: '6, 8', opacity: 0.85 })
        .bindTooltip(`Blocked Corridor (${seg.hazardName})`)
        .addTo(group);
    });
  }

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
          .bindPopup(`<strong>${o.id}</strong> (${o.vehicleCallsign})<br/>${o.fromFacilityName} → ${o.toLabel}<br/>ETA: ${o.route.durationMin}m | Risk: ${o.riskScore.toFixed(2)}`)
          .addTo(group);
      });
  }

  facilities.forEach((f) => {
    const isShelter = f.kind === 'shelter';
    if ((isShelter && !layers.shelters) || (!isShelter && !layers.depots)) return;
    const bg = !f.operational ? '#64748b' : f.kind === 'hospital' ? '#ef4444' : f.kind === 'shelter' ? '#f59e0b' : '#10b981';
    const letter = f.kind === 'hospital' ? 'H' : f.kind === 'shelter' ? 'S' : 'D';
    const icon = L.divIcon({
      className: 'hive-fac-icon',
      html: `<div style="width:24px;height:24px;border-radius:7px;background:${bg};color:white;font-weight:800;font-size:11px;display:flex;align-items:center;justify-content:center;border:2px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.45);opacity:${f.operational ? 1 : 0.5};">${letter}</div>`,
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    });
    L.marker([f.lat, f.lng], { icon, alt: `${f.name} (${f.kind})` })
      .bindPopup(`<strong>${f.name}</strong><br/>Type: ${f.kind.toUpperCase()} ${f.operational ? '' : '(OFFLINE)'}<br/>Water: ${Math.round(f.stock.water)} | Food: ${Math.round(f.stock.food)} | Med: ${Math.round(f.stock.medicine)}`)
      .addTo(group);
  });

  if (layers.sos) {
    sosRequests
      .filter((s) => s.createdTick <= tick && s.status !== 'fulfilled')
      .forEach((s) => {
        const color = s.urgencyScore >= 75 ? '#f43f5e' : s.urgencyScore >= 55 ? '#f59e0b' : '#38bdf8';
        L.circleMarker([s.lat, s.lng], { radius: s.urgencyScore >= 75 ? 8 : 6, color: '#ffffff', weight: 1.5, fillColor: color, fillOpacity: 0.92 })
          .bindPopup(`<strong>${s.id} • ${s.category.toUpperCase()}</strong><br/>${s.citizenName} (${s.peopleCount} people)<br/>Urgency: <strong>${s.urgencyScore}/100</strong><br/>Status: ${s.status.replace('_', ' ')}`)
          .addTo(group);
      });
  }

  if (layers.vehicles) {
    vehicles.forEach((v) => {
      const bg = getVehicleColor(v.type, v.status);
      const activeRing = v.status === 'en_route' ? 'box-shadow:0 0 0 4px rgba(236,72,153,0.35),0 2px 8px rgba(0,0,0,0.5);' : 'box-shadow:0 2px 6px rgba(0,0,0,0.45);';
      const icon = L.divIcon({
        className: 'hive-veh-icon',
        html: `<div style="width:22px;height:22px;border-radius:999px;background:${bg};color:white;font-weight:800;font-size:10px;display:flex;align-items:center;justify-content:center;border:2px solid #fff;${activeRing}">${getVehicleTag(v.type)}</div>`,
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      });
      L.marker([v.lat, v.lng], { icon, alt: `${v.callsign} ${v.type}` })
        .bindPopup(`<strong>${v.callsign}</strong> (${v.type.toUpperCase()})<br/>Driver: ${v.driverName}<br/>Status: ${v.status.replace('_', ' ')} | Fuel: ${Math.round(v.fuelPct)}%${v.etaMinutes ? `<br/>ETA: ${v.etaMinutes} min` : ''}`)
        .addTo(group);
    });
  }
}

