# Persona AI

An AI-powered chat app that simulates conversations with **Hitesh Choudhary** or
**Piyush Garg** (Chai aur Code), reflecting each instructor's real speaking style,
teaching approach, and personality — built with Next.js, TypeScript, Tailwind CSS,
and the OpenAI API.

> This is an educational fan project for a GenAI cohort assignment. It is an AI
> simulation of each person's public teaching persona, not the real person.

## Features

- Chat interface with streaming responses
- One-click persona switcher (Hitesh ⇄ Piyush), each with an independent
  conversation, its own system prompt, tone, and accent color
- Context management: sliding window + automatic background summarization so
  long conversations don't lose earlier context or blow up token cost
- Markdown-rendered assistant replies (code blocks, lists, bold, etc.)

## Tech stack

- **Next.js 16** (App Router) + **TypeScript**
- **Tailwind CSS 4**
- **OpenAI API** (`gpt-4o-mini`) via the official `openai` SDK, streamed to the client
- No database — conversation state lives in the browser tab (React state)

## Project structure

```
src/
  app/
    page.tsx                 Chat UI (persona switcher, message list, input)
    api/chat/route.ts        Streaming chat completion endpoint
    api/summarize/route.ts   Background context-summarization endpoint
  lib/
    personas.ts               Persona system prompts, traits, few-shot examples
    context.ts                Message-window + summary assembly logic
persona-data/
  hitesh/, piyush/            Raw source transcripts used to build the personas
docs/
  PERSONA_DATA.md             How persona data was collected & prepared
  PROMPT_ENGINEERING.md       Prompt design strategy
  CONTEXT_MANAGEMENT.md       How multi-turn context is kept without blowing up tokens
  SAMPLE_CONVERSATIONS.md     Real, unedited sample chats with both personas
```

## Setup & run locally

**Prerequisites:** Node.js 18+, an OpenAI API key.

```bash
# 1. Install dependencies
npm install

# 2. Add your OpenAI key
cp .env.example .env.local
# then edit .env.local and set OPENAI_API_KEY=sk-...

# 3. Run the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), pick a persona from the
switcher in the header, and start chatting.

### Production build

```bash
npm run build
npm start
```

### Deploying

The app is a standard Next.js app with two serverless route handlers
(`/api/chat`, `/api/summarize`) — it deploys to Vercel with zero config. Just
set the `OPENAI_API_KEY` environment variable in your hosting provider's
dashboard (do not commit it).

## How it works, in short

1. The user picks a persona and sends a message.
2. The client posts the recent conversation window (plus a running summary of
   anything older, if the chat has gone long) to `/api/chat`.
3. The server builds the full prompt — persona system prompt + a couple of
   few-shot example exchanges + the summary (if any) + recent turns — and
   streams the completion back token-by-token.
4. Once a conversation crosses the recent-window size, the client
   asynchronously asks `/api/summarize` to fold the oldest turns into a short
   running summary, so the model keeps long-range context without resending
   the entire transcript every request.

See `docs/` for the full writeup of persona data collection, prompt
engineering strategy, and context management approach.
