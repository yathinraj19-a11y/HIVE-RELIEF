import { NextResponse } from 'next/server';
import { agentReasonSchema } from '@/lib/validation';

/**
 * Pluggable LLM reasoning endpoint for Swarm Agents.
 * Validates incoming payloads with Zod and uses GEMINI_API_KEY when present in .env;
 * otherwise returns llmAvailable: false so the frontend uses its deterministic engine.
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

    const { agentName, context } = parsed.data;
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json({
        llmAvailable: false,
        reasoning: null,
        model: 'deterministic-swarm-v2',
      });
    }

    const prompt = `You are ${agentName} in HIVE RELIEF, an emergency supply chain AI swarm.
Context: ${JSON.stringify(context)}
Write a concise 1-2 sentence operational reasoning statement explaining your decision, metrics, and risk tradeoff.`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { maxOutputTokens: 120, temperature: 0.2 },
        }),
      }
    );

    if (!res.ok) {
      return NextResponse.json({
        llmAvailable: false,
        reasoning: null,
        model: 'deterministic-swarm-v2',
      });
    }

    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? null;
    return NextResponse.json({
      llmAvailable: Boolean(text),
      reasoning: text,
      model: text ? 'gemini-2.0-flash' : 'deterministic-swarm-v2',
    });
  } catch {
    return NextResponse.json({
      llmAvailable: false,
      reasoning: null,
      model: 'deterministic-swarm-v2',
    });
  }
}
