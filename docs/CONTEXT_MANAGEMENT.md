# Context Management Approach

Full source: `src/lib/context.ts`, `src/app/api/summarize/route.ts`,
`src/app/page.tsx` (conversation state).

## The problem

There's no database — each browser tab holds its own conversation state in
React state, per persona. If every request replayed the *entire* conversation
history to the model, cost and latency would grow unbounded as a
conversation gets long, and eventually the context window would need
truncation anyway (badly, if done naively by just chopping the oldest
messages with no record of what was lost).

## The approach: sliding window + background summarization

1. **Recent window.** Only the last `MAX_RECENT_TURNS` (16) messages are ever
   sent to the model verbatim (`buildMessages` in `context.ts`). This keeps
   per-request token cost bounded regardless of how long the conversation
   gets.
2. **Running summary.** Once a conversation's message count crosses the
   window size, the client asynchronously calls `POST /api/summarize` with
   the batch of messages that just fell out of the window plus the existing
   summary (if any). That endpoint asks `gpt-4o-mini` (temperature `0.2`, no
   persona voice) to fold them into an updated terse bullet-point summary —
   user goals, preferences, decisions established so far.
3. **Assembly order per request** (`buildMessages`): persona system prompt →
   few-shot anchor examples → the running summary (as a separate system
   message, explicitly labeled "for context only, do not repeat verbatim") →
   the verbatim recent window. This ordering matters: the summary sits
   *after* the few-shot examples so it doesn't get mistaken for part of the
   in-voice example exchange, and it's clearly labeled so the model treats it
   as background memory rather than something to quote back to the user.
4. **Per-persona isolation.** Switching personas swaps to a completely
   independent `{ messages, summary, summarizedUpTo }` state — asking Hitesh
   something never leaks into Piyush's conversation or vice versa, since
   they're different people having different conversations with the user.

## Why summarize instead of just truncating

Naively dropping the oldest messages once the window is full silently forgets
things the user told the model earlier in the conversation (their skill
level, what they've already tried, earlier decisions) — which directly hurts
the "maintains persona **and context** across long conversations" grading
criterion. Folding dropped turns into a summary preserves the substance
(facts, goals, decisions) while discarding the exact wording, which is the
right tradeoff: exact phrasing of a message from 20 turns ago rarely matters,
but the fact it established usually does.

## Why this is triggered client-side, not per-request server-side

The summarization call only needs to happen *once* per batch of messages that
falls out of the window — not on every single subsequent request. Doing the
bookkeeping (`summarizedUpTo` index) in the client conversation state means
the extra summarization LLM call only fires when the window actually
advances, not on every message, keeping the common case (short conversation)
completely free of the extra round-trip.
