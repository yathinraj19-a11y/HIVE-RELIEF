import { z } from 'zod';
import type { LanguageCode } from '@/data/i18n';
import { SwarmError } from '@/lib/errors';
import type {
  AutonomyLevel,
  DisasterType,
  RoadNode,
  SOSCategory,
  SupplyType,
  UserRole,
} from '@/types/swarm';

const DISASTER_TYPES: readonly DisasterType[] = [
  'flood',
  'cyclone',
  'earthquake',
  'wildfire',
  'monsoon',
];
const LANGUAGE_CODES: readonly LanguageCode[] = ['en', 'hi', 'kn', 'ta', 'te'];
const USER_ROLES: readonly UserRole[] = ['commander', 'driver', 'citizen'];
/** Ordered list of swarm autonomy levels. */
export const AUTONOMY_LEVELS: readonly AutonomyLevel[] = ['manual', 'assisted', 'autonomous'];

/** Ordered list of essential relief supply commodities. */
export const SUPPLY_KEYS: readonly SupplyType[] = [
  'water',
  'food',
  'medicine',
  'blankets',
  'fuel',
  'medical_kits',
];

/** Ordered list of Citizen SOS categories. */
export const SOS_CATEGORIES: readonly SOSCategory[] = [
  'water',
  'food',
  'medical',
  'rescue',
  'shelter',
];

/** Returns typed supply keys present on a supply manifest or stock map. */
export function typedSupplyKeys(obj: Partial<Record<SupplyType, number>>): SupplyType[] {
  return SUPPLY_KEYS.filter((k) => k in obj);
}

/** Looks up a road node by ID, throwing a typed `SwarmError` if missing. */
export function getRequiredRoadNode(map: Map<string, RoadNode>, id: string): RoadNode {
  const node = map.get(id);
  if (!node) {
    throw new SwarmError('ROAD_NODE_MISSING', `Road node "${id}" not found in road network`);
  }
  return node;
}

/** Type-safe parser for `DisasterType` select values. */
export function parseDisasterType(value: string, fallback: DisasterType = 'flood'): DisasterType {
  return DISASTER_TYPES.find((item) => item === value) ?? fallback;
}

/** Type-safe parser for `LanguageCode` select values. */
export function parseLanguageCode(value: string, fallback: LanguageCode = 'en'): LanguageCode {
  return LANGUAGE_CODES.find((item) => item === value) ?? fallback;
}

/** Type-safe parser for `UserRole` select values. */
export function parseUserRole(value: string, fallback: UserRole = 'commander'): UserRole {
  return USER_ROLES.find((item) => item === value) ?? fallback;
}

/** Type-safe parser for `AutonomyLevel` URL/input strings. */
export function parseAutonomyLevel(value: string | null): AutonomyLevel | null {
  if (!value) return null;
  return AUTONOMY_LEVELS.find((item) => item === value) ?? null;
}

/** Zod schema validating OSRM driving route API JSON responses. */
export const osrmResponseSchema = z.object({
  routes: z
    .array(
      z.object({
        geometry: z.object({
          coordinates: z.array(z.tuple([z.number(), z.number()])),
        }),
      })
    )
    .optional(),
});

/** Zod schema validating Gemini REST API JSON responses. */
export const geminiResponseSchema = z.object({
  candidates: z
    .array(
      z.object({
        content: z
          .object({
            parts: z.array(z.object({ text: z.string().optional() })).optional(),
          })
          .optional(),
      })
    )
    .optional(),
});

/** Zod schema validating internal `/api/agent-reason` JSON responses. */
export const agentReasonResponseSchema = z.object({
  llmAvailable: z.boolean().optional(),
  reasoning: z.string().nullable().optional(),
  model: z.string().optional(),
});

/** Zod schema validating Open-Meteo current weather JSON responses. */
export const openMeteoResponseSchema = z.object({
  current: z
    .object({
      temperature_2m: z.number().optional(),
      relative_humidity_2m: z.number().optional(),
      precipitation: z.number().optional(),
      wind_speed_10m: z.number().optional(),
      weather_code: z.number().optional(),
    })
    .optional(),
});

