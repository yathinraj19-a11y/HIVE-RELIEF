import { z } from 'zod';

/**
 * Strips HTML/script angle brackets and normalizes whitespace from user text inputs.
 * @param input Raw user-supplied string.
 * @returns Sanitized plain-text string.
 */
export function sanitizeText(input: string): string {
  return input
    .replace(/[<>]/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .trim();
}

/**
 * Zod validation schema for Citizen SOS Portal submissions.
 */
export const sosFormSchema = z
  .object({
    citizenName: z
      .string()
      .transform(sanitizeText)
      .pipe(z.string().min(2, 'Please enter a name (at least 2 characters).').max(80)),
    phone: z
      .string()
      .transform(sanitizeText)
      .pipe(
        z
          .string()
          .regex(/^[+\d\s()-]{7,20}$/, 'Enter a valid phone number (7–20 digits).')
      ),
    category: z.enum(['water', 'food', 'medical', 'rescue', 'shelter']),
    peopleCount: z.number().int().min(1, 'At least 1 person required.').max(500),
    vulnerableCount: z.number().int().min(0).max(500),
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
    note: z
      .string()
      .transform(sanitizeText)
      .pipe(z.string().max(500, 'Situation note must be 500 characters or fewer.')),
    language: z.enum(['en', 'hi', 'kn', 'ta', 'te']).default('en'),
  })
  .refine((data) => data.vulnerableCount <= data.peopleCount, {
    message: 'Vulnerable count cannot exceed total people affected.',
    path: ['vulnerableCount'],
  });

export type ValidatedSosInput = z.infer<typeof sosFormSchema>;

/**
 * Zod validation schema for Field Driver telemetry check-in.
 */
export const driverCheckInSchema = z.object({
  vehicleId: z.string().min(1).max(40),
  fuelPct: z.number().min(0).max(100),
  note: z.string().transform(sanitizeText).pipe(z.string().max(240)).optional(),
});

/**
 * Zod validation schema for `/api/agent-reason` POST payloads.
 */
export const agentReasonSchema = z.object({
  agentId: z.enum(['weather', 'fleet', 'inventory', 'triage', 'route', 'orchestrator']),
  agentName: z.string().transform(sanitizeText).pipe(z.string().min(1).max(80)),
  context: z.record(z.string(), z.union([z.string(), z.number()])),
});

