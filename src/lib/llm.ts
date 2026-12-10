import { AgentId } from '@/types/swarm';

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
}

/**
 * Pluggable LLM reasoning client.
 * Tries /api/agent-reason when enabled; always guarantees instant deterministic fallback
 * so the platform operates 100% reliably with zero external API keys.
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
      const data = await res.json();
      if (data.llmAvailable && data.reasoning) {
        return {
          text: data.reasoning,
          llmPowered: true,
          modelUsed: data.model ?? 'gemini-2.0-flash',
        };
      }
    }
  } catch {
    // Silent fallback to deterministic engine
  }

  return {
    text: input.fallbackText,
    llmPowered: false,
    modelUsed: 'deterministic-swarm-v2',
  };
}

