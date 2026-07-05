import { NextRequest } from "next/server";
import { getPersona } from "@/lib/personas";
import { buildMessages, type OpenAIMessage } from "@/lib/context";
import { createMistralClient, MISTRAL_CHAT_MODEL } from "@/lib/mistral";
import type { ChatTurn } from "@/lib/personas";

export const runtime = "nodejs";

interface ChatRequestBody {
  personaId: string;
  summary: string | null;
  recentMessages: ChatTurn[];
}

export async function POST(req: NextRequest) {
  if (!process.env.MISTRAL_API_KEY) {
    return new Response(
      JSON.stringify({ error: "MISTRAL_API_KEY is not configured on the server." }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }

  const client = createMistralClient(process.env.MISTRAL_API_KEY);

  const body = (await req.json()) as ChatRequestBody;
  const persona = getPersona(body.personaId);
  const messages: OpenAIMessage[] = buildMessages(
    persona,
    body.summary,
    body.recentMessages ?? []
  );

  const completion = await client.chat.completions.create({
    model: MISTRAL_CHAT_MODEL,
    messages,
    temperature: 0.8,
    stream: true,
  });

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        for await (const chunk of completion) {
          const delta = chunk.choices[0]?.delta?.content ?? "";
          if (delta) controller.enqueue(encoder.encode(delta));
        }
      } catch (err) {
        controller.error(err);
        return;
      }
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache",
    },
  });
}
