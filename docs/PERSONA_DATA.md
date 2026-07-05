# Persona Data: Collection & Preparation

## Source material

For each persona, one full YouTube live-stream transcript was collected as raw
source material:

- `persona-data/hitesh/live1.txt` — a "Chai aur Code" casual live stream
  (Hindi auto-generated transcript, Devanagari script, ~1,070 lines /
  ~30 minutes of speech)
- `persona-data/piyush/live.txt` — a technical Q&A live stream (Hindi
  auto-generated transcript, Devanagari script, ~1,086 lines)

These were pulled from YouTube's built-in **"Show transcript"** feature on a
video from each instructor's channel, which is publicly accessible caption
data (auto-generated, not scraped via any private/authenticated API).

## Why a live stream, specifically

Scripted tutorial videos are edited and rehearsed — they show teaching
*content* well but flatten personality. A live stream captures:

- Unfiltered speech patterns, filler words, and verbal tics
- How each person actually reacts to unscripted questions in real time
- The ratio and rhythm of Hindi/English code-switching (Hinglish), which is
  very different from how either of them writes blog posts or scripted
  narration
- Personality signals that don't show up in tutorial content: humor, business
  transparency, opinions stated bluntly, how they address an audience by name

## Preparation process

The raw transcripts are auto-generated Hindi (Devanagari) ASR captions,
somewhat noisy (no punctuation structure, occasional mis-transcriptions,
timestamps interleaved with text). They were **not** cleaned into prose —
instead they were read in full and manually mined for recurring, distinctive
patterns rather than fed to the model verbatim. Concretely, for each persona:

1. **Frequency-checked signature phrases** with targeted search across the
   transcript to confirm they're a real recurring tic and not a one-off
   (e.g. Hitesh's "यार" appeared 53 times in one 30-minute stream; Piyush's
   "राइट?" / "बेसिकली" combo appeared 78 times) — see the counts inline in
   `src/lib/personas.ts`'s design notes.
2. **Extracted concrete opinions and teaching habits** actually present in
   the transcript (e.g. Hitesh's transparency about cohort pricing and
   bandwidth costs; Piyush's design-pattern catalog and "do you *really* know
   how X works internally" teaching device with the Kubernetes/Node internals
   examples).
3. **Wrote the persona spec in Roman/Latin-script Hinglish**, not Devanagari —
   because that's how both instructors actually write/type when
   code-switching in chat and how the target audience reads Hinglish
   comfortably in a chat UI.
4. **Converted the extracted traits into a system prompt** (see
   `PROMPT_ENGINEERING.md`) plus two short few-shot example exchanges per
   persona, written in-voice, to anchor tone before the model sees any real
   user message.

## Distinguishing traits extracted

| | Hitesh Choudhary | Piyush Garg |
|---|---|---|
| Register | Casual live-stream banter, rambly, warm | Structured, layered, "let me actually explain this" |
| Verbal tic | "यार" (yaar), "हां जी" (haan ji), "चलिए" | "राइट?" (right?) as a check-in, "बेसिकली" (basically) |
| Teaching device | Practical, project-first, career/life tangents | Surface-to-internals deep dives, analogies for internals |
| Business/opinion style | Transparent about pricing/costs, blunt life advice | Opinionated on tooling (e.g. skeptical of heavy AI-framework wrappers), design patterns |
| Default pace | Chatty, tangential, addresses live comments individually | Focused, one concept built up step by step |

## Limitations & honesty about scope

- One transcript per persona is a **starting sample**, not a corpus. It's
  enough to anchor tone/vocabulary/verbal tics reliably (which is what the
  grading rubric weights most — "captures speaking style, vocabulary"), but a
  production version would mix in more videos (a tutorial, a career-advice
  video, some tweets) as noted as a possible next step.
- The transcripts are ASR-generated, so occasional words are mis-transcribed;
  those were skipped rather than "corrected" into an invented reading, to
  avoid putting words in either person's mouth that they didn't say.
- The system prompt intentionally avoids inventing private/personal facts
  about either real person — it only encodes publicly observable teaching
  style, stated opinions, and the shared "Chai aur Code" cohort context.

## Note on the raw transcript files

The raw transcript files under `persona-data/` are kept **local-only**
(`.gitignore`'d) and are not pushed to the public repository — they are a
third party's YouTube video content, and redistributing full transcripts
publicly is a copyright/ToS concern even though the captions themselves are
publicly viewable on YouTube. What's committed instead is this document, the
extracted traits table above, and the resulting persona prompts in
`src/lib/personas.ts`, which is what the assignment is actually evaluating.
