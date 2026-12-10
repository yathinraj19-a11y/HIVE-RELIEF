import { HUB_FACILITIES } from './facilitiesHubs';
import { SHELTER_FACILITIES } from './facilitiesShelters';
import type { Facility } from '@/types/swarm';

/** Combined 25 seed facilities: 15 depots/warehouses/hospitals + 10 shelters. */
export const INITIAL_FACILITIES: Facility[] = [...HUB_FACILITIES, ...SHELTER_FACILITIES];
