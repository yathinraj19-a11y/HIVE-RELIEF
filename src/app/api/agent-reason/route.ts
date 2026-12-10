import { NextResponse } from 'next/server';
import { DETERMINISTIC_MODEL_ID, GEMINI_MODEL_ID } from '@/lib/constants';
import { getErrorMessage } from '@/lib/errors';
import { geminiResponseSchema } from '@/lib/parsers';
import { agentReasonSchema } from '@/lib/validation';

async function requestGeminiReasoning(
  apiKey: string,
  agentName: string,
  context: Record<string, unknown>
): Promise<string | null> {
  const prompt = `You are ${agentName} in HIVE RELIEF, an emergency supply chain AI swarm.
Context: ${JSON.stringify(context)}
Write a concise 1-2 sentence operational reasoning statement explaining your decision, metrics, and risk tradeoff.`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL_ID}:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: 120, temperature: 0.2 },
      }),
    }
  );
  if (!res.ok) return null;

  const parsedGemini = geminiResponseSchema.safeParse(await res.json());
  if (!parsedGemini.success) return null;
  const partText = parsedGemini.data.candidates?.[0]?.content?.parts?.[0]?.text;
  return partText ? partText.trim() : null;
}

/**
 * Pluggable LLM reasoning endpoint for Swarm Agents.
 * Validates incoming payloads with Zod and uses GEMINI_API_KEY when present in .env;
 * otherwise returns llmAvailable: false so the frontend uses its deterministic engine.
 * @param req Incoming HTTP POST request.
 * @returns JSON reasoning payload or 400 validation error.
 */
export async function POST(req: Request) {
  try {
    const rawBody: unknown = await req.json();
    const parsed = agentReasonSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid reasoning payload', issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({
        llmAvailable: false,
        reasoning: null,
        model: DETERMINISTIC_MODEL_ID,
      });
    }

    const text = await requestGeminiReasoning(apiKey, parsed.data.agentName, parsed.data.context);
    return NextResponse.json({
      llmAvailable: Boolean(text),
      reasoning: text,
      model: text ? GEMINI_MODEL_ID : DETERMINISTIC_MODEL_ID,
    });
  } catch (err: unknown) {
    return NextResponse.json({
      llmAvailable: false,
      reasoning: null,
      model: DETERMINISTIC_MODEL_ID,
      fallbackReason: getErrorMessage(err, 'Malformed request body'),
    });
  }
}
