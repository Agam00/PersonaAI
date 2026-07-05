"use client";

import { useRef, useState, useEffect, FormEvent } from "react";
import ReactMarkdown from "react-markdown";
import { PERSONAS, type PersonaId, type ChatTurn } from "@/lib/personas";
import { MAX_RECENT_TURNS } from "@/lib/context";

interface ConversationState {
  messages: ChatTurn[];
  summary: string | null;
  summarizedUpTo: number;
}

function emptyConversation(): ConversationState {
  return { messages: [], summary: null, summarizedUpTo: 0 };
}

export default function Home() {
  const [personaId, setPersonaId] = useState<PersonaId>("hitesh");
  const [conversations, setConversations] = useState<
    Record<PersonaId, ConversationState>
  >({
    hitesh: emptyConversation(),
    piyush: emptyConversation(),
  });
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const persona = PERSONAS[personaId];
  const conversation = conversations[personaId];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversation.messages, isStreaming]);

  function updateConversation(
    id: PersonaId,
    updater: (prev: ConversationState) => ConversationState
  ) {
    setConversations((prev) => ({ ...prev, [id]: updater(prev[id]) }));
  }

  async function maybeFoldSummary(id: PersonaId, messages: ChatTurn[]) {
    const windowStart = Math.max(0, messages.length - MAX_RECENT_TURNS);
    const current = conversations[id];
    if (windowStart <= current.summarizedUpTo) return;

    const turnsToFold = messages.slice(current.summarizedUpTo, windowStart);
    try {
      const res = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          previousSummary: current.summary,
          turnsToFold,
        }),
      });
      const data = await res.json();
      updateConversation(id, (prev) => ({
        ...prev,
        summary: data.summary ?? prev.summary,
        summarizedUpTo: windowStart,
      }));
    } catch {
      // Non-fatal: worst case the next request keeps a slightly larger window.
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || isStreaming) return;

    const userTurn: ChatTurn = { role: "user", content: text };
    const activeId = personaId;
    const messagesAfterUser = [...conversations[activeId].messages, userTurn];

    updateConversation(activeId, (prev) => ({
      ...prev,
      messages: messagesAfterUser,
    }));
    setInput("");
    setIsStreaming(true);

    const recentMessages = messagesAfterUser.slice(-MAX_RECENT_TURNS);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          personaId: activeId,
          summary: conversations[activeId].summary,
          recentMessages,
        }),
      });

      if (!res.body) throw new Error("No response body");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let assistantText = "";

      updateConversation(activeId, (prev) => ({
        ...prev,
        messages: [...prev.messages, { role: "assistant", content: "" }],
      }));

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        assistantText += decoder.decode(value, { stream: true });
        const snapshot = assistantText;
        updateConversation(activeId, (prev) => {
          const next = [...prev.messages];
          next[next.length - 1] = { role: "assistant", content: snapshot };
          return { ...prev, messages: next };
        });
      }

      const finalMessages = [
        ...messagesAfterUser,
        { role: "assistant" as const, content: assistantText },
      ];
      await maybeFoldSummary(activeId, finalMessages);
    } catch {
      updateConversation(activeId, (prev) => ({
        ...prev,
        messages: [
          ...prev.messages,
          {
            role: "assistant",
            content:
              "Arre yaar, kuch gadbad ho gayi request mein. Check the server console / API key and try again.",
          },
        ],
      }));
    } finally {
      setIsStreaming(false);
    }
  }

  return (
    <div className="flex flex-col flex-1 h-screen bg-zinc-50 dark:bg-zinc-950">
      <header className="border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
              Persona AI
            </h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Chat with an AI simulation of a Chai aur Code instructor
            </p>
          </div>
          <div className="flex gap-1 rounded-full bg-zinc-100 dark:bg-zinc-800 p-1">
            {(Object.values(PERSONAS)).map((p) => (
              <button
                key={p.id}
                onClick={() => setPersonaId(p.id)}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
                  personaId === p.id
                    ? "bg-white dark:bg-zinc-950 shadow text-zinc-900 dark:text-zinc-50"
                    : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                }`}
              >
                <span>{p.avatarEmoji}</span>
                {p.name.split(" ")[0]}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto px-4 py-6 flex flex-col gap-4">
          {conversation.messages.length === 0 && (
            <div className="flex flex-col items-center justify-center text-center py-20 gap-3">
              <span className="text-4xl">{persona.avatarEmoji}</span>
              <p className="text-zinc-500 dark:text-zinc-400 max-w-sm">
                {persona.greeting}
              </p>
            </div>
          )}

          {conversation.messages.map((m, i) => (
            <div
              key={i}
              className={`flex gap-3 ${
                m.role === "user" ? "flex-row-reverse" : "flex-row"
              }`}
            >
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-base"
                style={{
                  background: m.role === "assistant" ? persona.accent : "#e4e4e7",
                }}
              >
                {m.role === "assistant" ? persona.avatarEmoji : "🙂"}
              </div>
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                  m.role === "user"
                    ? "bg-zinc-900 text-zinc-50 dark:bg-zinc-100 dark:text-zinc-900"
                    : "bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-100"
                }`}
              >
                {m.role === "assistant" ? (
                  <div className="prose-chat">
                    <ReactMarkdown>{m.content || "…"}</ReactMarkdown>
                  </div>
                ) : (
                  <p className="whitespace-pre-wrap">{m.content}</p>
                )}
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>
      </main>

      <form
        onSubmit={handleSubmit}
        className="border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900"
      >
        <div className="max-w-3xl mx-auto px-4 py-3 flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Message ${persona.name}...`}
            className="flex-1 rounded-full border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-4 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-offset-2 dark:focus:ring-offset-zinc-900"
            style={{ ["--tw-ring-color" as string]: persona.accent }}
            disabled={isStreaming}
          />
          <button
            type="submit"
            disabled={isStreaming || !input.trim()}
            className="rounded-full px-5 py-2.5 text-sm font-medium text-white disabled:opacity-40"
            style={{ background: persona.accent }}
          >
            {isStreaming ? "..." : "Send"}
          </button>
        </div>
      </form>
    </div>
  );
}
