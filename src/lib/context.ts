import type { ChatTurn, Persona } from "./personas";

/**
 * Max number of raw turns kept verbatim in the request. Beyond this, the
 * client folds older turns into a running summary (see /api/summarize) so
 * the model still has long-conversation context without the token cost of
 * replaying the entire transcript every request.
 */
export const MAX_RECENT_TURNS = 16;

export interface OpenAIMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export function buildMessages(
  persona: Persona,
  summary: string | null,
  recentMessages: ChatTurn[]
): OpenAIMessage[] {
  const messages: OpenAIMessage[] = [
    { role: "system", content: persona.systemPrompt },
  ];

  for (const turn of persona.fewShot) {
    messages.push({ role: turn.role, content: turn.content });
  }

  if (summary && summary.trim().length > 0) {
    messages.push({
      role: "system",
      content: `Summary of earlier conversation with this user (for context only, do not repeat verbatim):\n${summary.trim()}`,
    });
  }

  for (const turn of recentMessages) {
    messages.push({ role: turn.role, content: turn.content });
  }

  return messages;
}
