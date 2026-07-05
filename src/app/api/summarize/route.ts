import { NextRequest, NextResponse } from "next/server";
import { createMistralClient, MISTRAL_CHAT_MODEL } from "@/lib/mistral";
import type { ChatTurn } from "@/lib/personas";

export const runtime = "nodejs";

interface SummarizeRequestBody {
  previousSummary: string | null;
  turnsToFold: ChatTurn[];
}

export async function POST(req: NextRequest) {
  if (!process.env.MISTRAL_API_KEY) {
    return NextResponse.json(
      { error: "MISTRAL_API_KEY is not configured on the server." },
      { status: 500 }
    );
  }

  const client = createMistralClient(process.env.MISTRAL_API_KEY);

  const body = (await req.json()) as SummarizeRequestBody;
  const transcript = body.turnsToFold
    .map((t) => `${t.role === "user" ? "User" : "Assistant"}: ${t.content}`)
    .join("\n");

  const completion = await client.chat.completions.create({
    model: MISTRAL_CHAT_MODEL,
    temperature: 0.2,
    messages: [
      {
        role: "system",
        content:
          "You compress chat history into a short factual summary (max 6 bullet points) " +
          "capturing user goals, preferences, and any decisions or facts established so far. " +
          "Be terse. Do not editorialize or add persona flavor — this is for internal context only.",
      },
      {
        role: "user",
        content: `Existing summary (may be empty):\n${body.previousSummary ?? "(none)"}\n\nNew turns to fold in:\n${transcript}\n\nReturn the updated combined summary.`,
      },
    ],
  });

  const summary = completion.choices[0]?.message?.content ?? body.previousSummary ?? "";
  return NextResponse.json({ summary });
}
