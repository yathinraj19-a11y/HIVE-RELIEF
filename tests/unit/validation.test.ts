import { describe, expect, it } from 'vitest';
import { agentReasonSchema, driverCheckInSchema, sanitizeText, sosFormSchema } from '@/lib/validation';

describe('Input Sanitization & Zod Validation Schemas', () => {
  it('strips HTML angle brackets and control chars from user text', () => {
    expect(sanitizeText('  <script>alert(1)</script> Help needed  ')).toBe(
      'scriptalert(1)/script Help needed'
    );
  });

  it('rejects invalid Citizen SOS submissions and accepts valid sanitized inputs', () => {
    const invalid = sosFormSchema.safeParse({
      citizenName: 'A',
      phone: 'abc',
      category: 'rescue',
      peopleCount: 2,
      vulnerableCount: 5,
      lat: 12.97,
      lng: 77.59,
      note: 'Test',
      language: 'en',
    });
    expect(invalid.success).toBe(false);

    const valid = sosFormSchema.safeParse({
      citizenName: '  Anitha Murthy  ',
      phone: '+91 98450 12345',
      category: 'medical',
      peopleCount: 6,
      vulnerableCount: 2,
      lat: 12.97,
      lng: 77.59,
      note: '<b>Urgent</b> insulin needed',
      language: 'kn',
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.citizenName).toBe('Anitha Murthy');
      expect(valid.data.note).toBe('bUrgent/b insulin needed');
    }
  });

  it('validates driver check-in and agent reasoning payloads', () => {
    expect(driverCheckInSchema.safeParse({ vehicleId: 'veh-1', fuelPct: 80, note: 'Clear' }).success).toBe(true);
    expect(driverCheckInSchema.safeParse({ vehicleId: '', fuelPct: 120 }).success).toBe(false);
    expect(
      agentReasonSchema.safeParse({
        agentId: 'route',
        agentName: 'Route Safety Agent',
        context: { risk: 0.14 },
      }).success
    ).toBe(true);
  });
});

