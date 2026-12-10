/** Earth mean radius in kilometers for haversine geodesic calculations. */
export const EARTH_RADIUS_KM = 6371;

/** Approximate degrees of latitude per kilometer. */
export const KM_PER_DEG_LAT = 111.0;

/** Simulated clock start time (10:00 AM) expressed in minutes from midnight. */
export const SIM_BASE_MINUTES = 600;

/** Simulated elapsed minutes represented by a single discrete simulation tick. */
export const MINUTES_PER_TICK = 2;

/** Urgency score threshold for Priority-1 critical classification. */
export const URGENCY_CRITICAL_THRESHOLD = 75;

/** Urgency score threshold for elevated priority classification. */
export const URGENCY_ELEVATED_THRESHOLD = 55;

/** Risk threshold above which Assisted autonomy requires human Commander approval. */
export const ASSISTED_RISK_THRESHOLD = 0.45;

/** SOS urgency threshold above which Assisted autonomy requires human Commander approval. */
export const ASSISTED_URGENCY_THRESHOLD = 88;

/** Hazard severity threshold at which road edges are considered blocked for land vehicles. */
export const HAZARD_BLOCK_SEVERITY = 0.7;

/** Hazard severity threshold used for map blocked-road overlays. */
export const HAZARD_MAP_BLOCK_SEVERITY = 0.65;

/** Hazard severity threshold triggering mid-transit route re-planning. */
export const HAZARD_REROUTE_SEVERITY = 0.72;

/** Minimum vehicle fuel percentage eligible for autonomous dispatch. */
export const MIN_DISPATCH_FUEL_PCT = 30;

/** Fuel threshold below which Fleet Tracker emits a low-fuel alert. */
export const LOW_FUEL_ALERT_PCT = 35;

/** Hours-of-runway threshold below which Inventory Scout flags critical shortages. */
export const LOW_RUNWAY_HOURS = 36;

/** Critical hours-of-runway threshold triggering high-urgency restock orders. */
export const CRITICAL_RUNWAY_HOURS = 24;

/** Days-to-expiry threshold triggering expiry alerts. */
export const EXPIRY_ALERT_DAYS = 7;

/** Maximum Time-Machine snapshot history retained in store. */
export const MAX_SNAPSHOT_HISTORY = 60;

/** Maximum Swarm Debate messages retained in store. */
export const MAX_DEBATE_MESSAGES = 80;

/** Maximum notifications retained in store. */
export const MAX_NOTIFICATIONS = 30;

/** Default deterministic reasoning model identifier when GEMINI_API_KEY is unset. */
export const DETERMINISTIC_MODEL_ID = 'deterministic-swarm-v2';

/** Google Gemini model identifier used when GEMINI_API_KEY is configured. */
export const GEMINI_MODEL_ID = 'gemini-2.0-flash';

/** Mapping from supported SOS portal language codes to BCP-47 speech recognition tags. */
export const BCP47_BY_LANGUAGE: Record<'en' | 'hi' | 'kn' | 'ta' | 'te', string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  kn: 'kn-IN',
  ta: 'ta-IN',
  te: 'te-IN',
};

/** Shared dark tooltip style object for Recharts visualizations. */
export const RECHARTS_TOOLTIP_STYLE = {
  backgroundColor: '#0f172a',
  borderColor: '#334155',
  borderRadius: '10px',
  color: '#f8fafc',
  fontSize: '12px',
} as const;

