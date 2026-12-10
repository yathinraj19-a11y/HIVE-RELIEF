import { describe, expect, it, vi } from 'vitest';
import { roadNodeById } from '@/lib/astar';
import { DETERMINISTIC_MODEL_ID, GEMINI_MODEL_ID } from '@/lib/constants';
import { generateAgentReasoning } from '@/lib/llm';
import {
  getRequiredRoadNode,
  parseAutonomyLevel,
  parseDisasterType,
  parseLanguageCode,
  parseUserRole,
  typedSupplyKeys,
} from '@/lib/parsers';

describe('Safe Parsers & Optional Gemini Reasoning Client', () => {
  it('safely parses domain enums with fallbacks instead of unsafe casts', () => {
    expect(parseDisasterType('wildfire')).toBe('wildfire');
    expect(parseDisasterType('unknown')).toBe('flood');
    expect(parseLanguageCode('kn')).toBe('kn');
    expect(parseLanguageCode('fr')).toBe('en');
    expect(parseUserRole('driver')).toBe('driver');
    expect(parseUserRole('admin')).toBe('commander');
    expect(parseAutonomyLevel('autonomous')).toBe('autonomous');
    expect(parseAutonomyLevel('invalid')).toBeNull();
    expect(typedSupplyKeys({ water: 100, food: 50 })).toEqual(['water', 'food']);
  });

  it('throws typed SwarmError when road node lookup fails', () => {
    expect(getRequiredRoadNode(roadNodeById, 'n-majestic').name).toContain('Majestic');
    expect(() => getRequiredRoadNode(roadNodeById, 'non-existent-node')).toThrow(
      /not found in road network/i
    );
  });

  it('uses Gemini response when available and falls back deterministically on offline/error', async () => {
    const originalFetch = globalThis.fetch;

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        llmAvailable: true,
        reasoning: 'Avoided flooded bridge using alternate arterial corridor.',
        model: GEMINI_MODEL_ID,
      }),
    });
    const aiRes = await generateAgentReasoning({
      agentId: 'route',
      agentName: 'Route Safety Agent',
      context: { risk: 0.14 },
      fallbackText: 'Deterministic route fallback.',
    });
    expect(aiRes).toEqual({
      text: 'Avoided flooded bridge using alternate arterial corridor.',
      llmPowered: true,
      modelUsed: GEMINI_MODEL_ID,
    });

    globalThis.fetch = vi.fn().mockRejectedValue(new Error('Network down'));
    const fallbackRes = await generateAgentReasoning({
      agentId: 'route',
      agentName: 'Route Safety Agent',
      context: { risk: 0.14 },
      fallbackText: 'Deterministic route fallback.',
    });
    expect(fallbackRes).toEqual({
      text: 'Deterministic route fallback.',
      llmPowered: false,
      modelUsed: DETERMINISTIC_MODEL_ID,
      fallbackReason: 'Network down',
    });

    globalThis.fetch = originalFetch;
  });
});

