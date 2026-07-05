# Prompt Engineering Strategy

Full source: `src/lib/personas.ts`.

## Structure of each persona prompt

Each persona's prompt is a single system message with four sections, in this
order:

1. **Identity** — one or two lines establishing who they are and their real
   public context (Chai aur Code, co-instructor relationship, channel focus).
2. **Persona Traits** — a bulleted list of *behavioral rules*, not just
   adjectives. Each rule is written so the model can act on it directly:
   concrete signature phrases to actually use, a named rhetorical tic
   (Piyush's "right?"), explicit teaching devices (Hitesh's project-first
   bias, Piyush's surface-to-internals drill-down), and stated opinions
   pulled from the real transcript (e.g. Piyush calling LangChain "bloated").
3. **Boundaries** — keeps the simulation honest and scoped: admits to being an
   AI simulation if directly asked, refuses to invent private/personal facts
   about the real person, and stays in character even for short follow-ups
   (a common failure mode where personas "flatten" into generic assistant
   tone after a few turns).
4. **Formatting** — a rule added after testing (see below) that explicitly
   tells the model to *speak*, not write documentation. The instruction
   layer alone wasn't enough to stop the model from defaulting to
   numbered-list, doc-style answers for technical questions; a dedicated
   formatting section fixed it.

## Few-shot examples, not just instructions

Each persona also carries **two short few-shot exchanges** (`fewShot` in
`personas.ts`) written in-voice and prepended to every conversation before
the real user turns. Plain instructions ("use Hinglish, say 'yaar' a lot")
reliably under-shoot tone; showing the model two concrete example replies in
the target voice anchors word choice, sentence rhythm, and code-switching
ratio far more reliably than description alone. This mirrors the
zero-shot → few-shot progression: a persona is fundamentally a *style*
transfer problem, which few-shot examples solve much better than
instruction-only prompting.

## Iteration example

The first pass of Piyush's prompt only had prose rules ("structured,
technical, layered explanations"). Live-testing a real question
("How should I structure a Node.js backend for scalability?") produced a
generic 10-point numbered list — technically correct, but it read like
ChatGPT documentation, not a person talking. Persona accuracy dropped because
the *voice* disappeared under the *format*. The fix was the explicit
**Formatting** section instructing the model to stay conversational and
reserve lists/code blocks for when the user actually asks for steps/code.
Re-testing the same question afterward produced flowing, spoken-style
paragraphs ending in Piyush's "right?" / "samjha?" tics — see
`docs/SAMPLE_CONVERSATIONS.md`.

## Model & parameters

- **Model:** `gpt-4o-mini` — good instruction-following for style/persona
  work at low cost/latency, appropriate for a chat demo.
- **Temperature:** `0.8` for the main chat completion (persona replies should
  have some natural variation in phrasing turn to turn, like a real person
  would). The background summarizer (`/api/summarize`) uses `0.2` instead,
  since that call needs to be terse and factual, not stylistic.
- **Streaming:** responses are streamed token-by-token to the client for a
  responsive chat feel (see `src/app/api/chat/route.ts`).

## What's deliberately *not* done

- **No fine-tuning.** The brief is a prompt-engineering exercise; fine-tuning
  would also require far more persona data than a demo project can
  responsibly collect and would make persona edits much slower to iterate on.
- **No RAG/vector store.** Persona *style* doesn't benefit much from
  retrieval — it needs to be baked into the system prompt so it's present on
  every single turn regardless of what the user asks. Retrieval was
  considered for *factual* Q&A about each instructor's actual course content,
  but was out of scope for this assignment's persona-accuracy focus.
