import { DETERMINISTIC_MODEL_ID, GEMINI_MODEL_ID } from '@/lib/constants';
import { getErrorMessage } from '@/lib/errors';
import { agentReasonResponseSchema } from '@/lib/parsers';
import type { AgentId } from '@/types/swarm';

export interface ReasoningInput {
  agentId: AgentId;
  agentName: string;
  context: Record<string, string | number>;
  fallbackText: string;
}

export interface ReasoningOutput {
  text: string;
  llmPowered: boolean;
  modelUsed: string;
  fallbackReason?: string;
}

/**
 * Pluggable LLM reasoning client.
 * Queries `/api/agent-reason` when enabled and guarantees deterministic fallback
 * with typed error metadata so the platform operates reliably with zero API keys.
 * @param input Agent identifier, telemetry context, and deterministic fallback copy.
 * @returns Reasoning text, provenance flag, and model identifier.
 */
export async function generateAgentReasoning(input: ReasoningInput): Promise<ReasoningOutput> {
  try {
    const res = await fetch('/api/agent-reason', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        agentId: input.agentId,
        agentName: input.agentName,
        context: input.context,
      }),
    });
    if (res.ok) {
      const parsed = agentReasonResponseSchema.safeParse(await res.json());
      if (parsed.success && parsed.data.llmAvailable && parsed.data.reasoning) {
        return {
          text: parsed.data.reasoning,
          llmPowered: true,
          modelUsed: parsed.data.model ?? GEMINI_MODEL_ID,
        };
      }
    }
    return {
      text: input.fallbackText,
      llmPowered: false,
      modelUsed: DETERMINISTIC_MODEL_ID,
    };
  } catch (err: unknown) {
    return {
      text: input.fallbackText,
      llmPowered: false,
      modelUsed: DETERMINISTIC_MODEL_ID,
      fallbackReason: getErrorMessage(err, 'LLM endpoint unreachable'),
    };
  }
}
