import { useMemo, useState } from 'react';
import { driverCheckInSchema } from '@/lib/validation';
import { useSwarmStore } from '@/store/useSwarmStore';
import type { VehicleType } from '@/types/swarm';

/**
 * Custom hook encapsulating Fleet filtering, vehicle selection, route playback scrubbing,
 * and Zod-validated Field Driver telemetry check-ins.
 */
export function useFleetManagement() {
  const [typeFilter, setTypeFilter] = useState<'all' | VehicleType>('all');
  const [selectedId, setSelectedId] = useState<string>('veh-1');
  const [checkInNote, setCheckInNote] = useState('');
  const [checkInError, setCheckInError] = useState<string | null>(null);
  const [playbackIdx, setPlaybackIdx] = useState(0);

  const vehicles = useSwarmStore((s) => s.vehicles);
  const orders = useSwarmStore((s) => s.orders);
  const driverCheckIn = useSwarmStore((s) => s.driverCheckIn);

  const filteredVehicles = useMemo(
    () => (typeFilter === 'all' ? vehicles : vehicles.filter((v) => v.type === typeFilter)),
    [typeFilter, vehicles]
  );

  const selectedVehicle = vehicles.find((v) => v.id === selectedId) ?? vehicles[0];
  const selectedOrder = orders.find((o) => o.id === selectedVehicle?.assignedOrderId);

  const selectVehicle = (id: string, routeIndex: number) => {
    setSelectedId(id);
    setPlaybackIdx(routeIndex);
  };

  const submitCheckIn = () => {
    const parsed = driverCheckInSchema.safeParse({
      vehicleId: selectedVehicle.id,
      fuelPct: Math.min(100, Math.round(selectedVehicle.fuelPct)),
      note: checkInNote,
    });
    if (!parsed.success) {
      setCheckInError(parsed.error.issues[0]?.message ?? 'Invalid check-in input');
      return;
    }
    setCheckInError(null);
    driverCheckIn(parsed.data.vehicleId, parsed.data.fuelPct, parsed.data.note);
    setCheckInNote('');
  };

  const markRefueled = () => {
    driverCheckIn(selectedVehicle.id, 100, 'Refueled at forward depot');
  };

  return {
    typeFilter,
    setTypeFilter,
    vehiclesCount: vehicles.length,
    filteredVehicles,
    selectedVehicle,
    selectedOrder,
    playbackIdx,
    setPlaybackIdx,
    checkInNote,
    setCheckInNote,
    checkInError,
    selectVehicle,
    submitCheckIn,
    markRefueled,
  };
}

