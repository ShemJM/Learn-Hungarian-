# Learn Hungarian 🇭🇺 — Tanulj magyarul!

An interactive Svelte web app that teaches you Hungarian from scratch: a guided course,
themed vocabulary lessons, grammar guides with typed drills, mixed practice sessions,
spaced-repetition review, graded reading, real-life conversation practice, audio throughout,
microphone-based pronunciation checks, and mini games to make it all stick.

## Features

- **🧭 A guided course** — twelve ordered units, from first words to the conditional mood,
  that interleave lessons, grammar, practice sessions, dialogues and readings in an order
  that builds, each ending in a mixed *checkpoint*. The course recommends exactly one next
  step (soft gating — nothing is ever locked), already-fluent learners can mark whole units
  as known ("I know this") to jump ahead, and the Home dashboard's main button always knows
  where you left off.
- **📱 Reels — doom-scroll Hungarian** — a full-screen, TikTok-style vertical feed where
  every swipe is a one-screen micro-lesson: eighteen kinds of reel cut from the course (new
  words, phrases, quick-check and listening questions, gap-fills, word-order tiles, typed
  recall, say-it-out-loud with the pronunciation checker, grammar bites and tables, "can you
  say it?" drills, verb tables and conjugation checks across past/conditional/imperative,
  dialogue snippets, reading sentences, alphabet letters, citizenship interview questions) plus
  forty hand-written *bites*: did-you-knows, false friends, common mistakes, idioms, memory
  hooks and life in Hungary. It is built to teach, not just to scroll: word reels ask "Got it /
  Not yet", anything you miss comes back a few reels later as a *different* exercise on the
  same item, every dozen reels a recap shows what you missed, and answers feed spaced
  repetition. A **Due** tab turns today's spaced-repetition deck into reels; a settings sheet
  filters reel types and topics, sets a daily goal (shown as a ring in the top bar, with a
  celebration reel when you hit it) and switches on **lean-back mode** — hands-free listening
  that plays each reel and moves on by itself, pausing on anything you need to answer. Audio
  autoplays as each reel snaps into view (mute, 🐢 slow replay), and double-tapping saves a reel
  to the *Saved* tab. Arrow keys / `j` `k` scroll on desktop, `l` saves.
- **✏️ A learn-by-doing exercise engine** — every lesson and grammar guide has a practice
  session mixing multiple choice, typed translation (EN→HU), cloze gap-fill, word-order
  tiles, and listening dictation. Typed answers are graded accent-leniently, corrections are
  always shown, and production items feed the spaced-repetition deck so practice counts.
- **📚 14 themed lessons** (greetings, numbers, family, food, around town, time, talking
  about the past, verbs, interviews, adjectives & colours, health & the body, weather &
  seasons, plans & dreams, opinions & connectors) — every word with an English translation,
  a phonetic guide and audio. Each lesson has a *Learn*, *Practise speaking* and *Quiz* tab.
- **🔁 Spaced repetition that knows your weak spots** — a Leitner deck of words *and*
  phrases, released lesson-by-lesson as you progress through the course. Brand-new cards are
  taught (shown with audio) before they are tested; every card tracks its mistake history,
  practice sessions lean toward the cards you keep missing, and a 🎯 *weak words workout*
  drills your eight hardest cards on demand. An on-screen accent bar (á é í ó ö ő ú ü ű)
  helps keyboards without Hungarian accents.
- **✏️ Quizzes** — multiple-choice in both directions (HU→EN and EN→HU) with instant feedback,
  mistake review and per-lesson best scores.
- **🔊 Audio everywhere** — Hungarian text-to-speech (Web Speech API, `hu-HU` voice) on every
  word, phrase, example sentence, reading and dialogue line.
- **🎤 Pronunciation checks** — speak into your microphone and get a similarity score against
  the target phrase (speech recognition + Levenshtein scoring), with a dedicated
  *Pronunciation Lab* including a tongue-twister corner (`gyógyszertár`, anyone?) and full
  **alphabet practice**: say each of the 44 letters' names plus a word that uses it (`bé, mint
  bicikli`) — the same way Hungarians spell things out loud.
- **🧩 16 grammar guides, each with typed drills** — from the alphabet, vowel harmony and
  cases up to the future (fog/majd/lesz), the conditional, the imperative, coverbs (meg-,
  el-, ki-… and when they detach), postpositions and comparison. All with audio examples,
  tables and a *Practise this* session.
- **⚙️ Verb trainer with four forms** — full present, past, conditional *and* imperative
  tables (indefinite + definite) for 20 verbs, irregulars included (legyél!, gyere!, edd
  meg!, vegyél…), with a four-way toggle on both the browsable tables and the typing drill.
- **👂 Listening at word and sentence level** — the Listening Challenge has a Words mode
  (hear it, pick the meaning) and a Phrases mode: true dictation over the phrases you have
  unlocked in the course. Checkpoints double down on listening too.
- **📖 Reading exercises** — six graded texts (Beginner to Intermediate+) with tap-to-reveal
  translations, read-aloud audio and comprehension questions.
- **💬 Conversation skills** — eleven real-life dialogues (café, market, directions,
  restaurant, meeting someone, the doctor's, weather small talk, booking by phone, debating
  holiday plans, two interview rehearsals). Study mode, then *role-play mode*: the app speaks
  the other part and you say your lines out loud with pronunciation scoring.
- **🎲 Mini games** — a full-screen *Quick Fire* speed round (a word flashes up, tap its
  translation before the timer runs out — built for a spare few minutes one-handed),
  flashcards, matching pairs, word scramble, sentence builder and a listening challenge. Best
  scores are saved.
- **👵 Grandma's House** — a first test of learning by doing: one top-down 2D room where the
  Hungarian is the controls. Grandma asks for things, and the ending says where (*dobozba* into the
  box, *dobozra* onto it); then you build your own sentences and her grandson Peti does exactly what
  you said. Covers into/onto, in/on and out of/off. An ending you miss comes back two errands later.
- **🧩 Puzzle games for remembering words** — a **Translation Crossword** generated fresh from
  the course vocabulary every time (English clues, Hungarian answers, classic numbering, tap-to-type
  grid with an accent row, check / reveal, 7/10 when only the accents are off) and a **Word Search**
  (easy / normal / hard grids, English clues, tap-or-drag selection, hints, every found word read
  aloud). Both make you retrieve the Hungarian from the English meaning — the direction that counts
  in conversation.
- **🧪 Suffix Lab** — exercises on exactly the endings that trip learners up: the personal verb
  endings for én / te / ő / mi / ti / ők in the present, past and conditional (both indefinite and
  definite, including the -ott/-ett forms and the -ssa/-zzük assimilations), the possessive endings
  (házam, kutyád, nevünk, anyja…) and the case endings (-ban/-ben, -ba/-be, -n/-on/-en, -val/-vel
  with its assimilation, Budapesten vs Londonban…). *Tap the ending* mode offers the harmony
  siblings (-ok / -ek / -ök) as distractors; *Type the word* mode asks for the finished form. Every
  answer is spoken and explained in one line, mistakes are collected for a retry round, and the
  verb questions are built by decomposing the hand-written conjugation tables, so only genuinely
  regular stem + ending forms are asked.
- **📈 Progress tracking** — course steps, quiz and exercise scores, spaced-repetition state,
  known words, completed readings/dialogues and pronunciation stars, persisted in
  `localStorage`.
- **🪪 Citizenship interview prep** — common naturalisation (honosítás) interview questions
  about yourself, your home, your job, your family, your daily life and your Hungarian
  studies, each with model answers and grammar tips, plus interactive sentence builders so
  you can assemble grammatically correct answers about your own real job, region and children.
- **📓 Interview workbook** — write your own true answer to every interview question and keep
  it. Answers, private notes and a "ready to say" tick are saved to `localStorage` on your own
  device as you type and are never uploaded anywhere. Start from a model answer with one click,
  hear your own answer read back, and switch on rehearsal mode to hide the models and practise
  from your own words. Because the answers live only in that browser, the workbook also lets
  you download a `.json` backup (and restore or merge one), export a plain-text revision sheet,
  or print the whole thing as a question-and-answer sheet for the day itself.

## Getting started

```bash
npm install
npm run dev      # start the dev server
npm run build    # production build into dist/
npm run preview  # serve the production build
npm test         # run the unit + smoke test suite (vitest)
```

Then open the printed URL (typically http://localhost:5173).

## Browser notes

- **Audio (text-to-speech)** works in all modern browsers. A Hungarian (`hu-HU`) voice gives
  the most authentic audio — Chrome and Edge ship one; other browsers fall back to the default voice.
- **Pronunciation checking (speech recognition)** uses the Web Speech API's
  `SpeechRecognition`, currently supported in **Chrome and Edge**. The app detects support and
  degrades gracefully elsewhere (you can still listen and repeat).
- The microphone permission prompt appears the first time you press "🎤 Say it".

## Tech

- [Svelte 5](https://svelte.dev) (runes) + [Vite](https://vitejs.dev)
- [Vitest](https://vitest.dev) + jsdom — 200+ tests covering the course engine, exercise
  builders, spaced repetition, quiz engine, text/scoring utilities, progress store (including
  legacy-save migration), router, data integrity and a mounted-app smoke test
- No backend, no API keys: audio and speech recognition run entirely in the browser
- Hash-based routing, so the build is a fully static site you can host anywhere

## Project layout

```
src/
  App.svelte            app shell + navigation
  pages/                one component per section (Lessons, Grammar, Reading, ...)
  lib/
    data/               the course content (course units, lessons, grammar, readings, dialogues, citizenship, reel bites, suffix tables)
    components/         shared UI (AudioButton, PronunciationCheck, Quiz, ExerciseRunner, AccentBar)
    games/              the mini games (+ crossword.js / wordsearch.js puzzle generators)
    suffixes.js         Suffix Lab question builder: decomposes real forms into stem + ending, builds choices
    reels.js            reels feed: reel catalog and builders, weighted endless batches, filters, re-queue, Due channel
    course.js           course progression: step completion, next step, review-pool gating
    exercises.js        exercise session builders (mcq / typed / cloze / word order / dictation)
    srs.js              Leitner spaced-repetition scheduling
    speech.js           text-to-speech + speech recognition + scoring
    quiz.js             quiz generation and grading
    verbdrill.js        conjugation drill builder (present + past)
    text.js             normalisation, Levenshtein, shuffle/scramble helpers
    progress.js         localStorage-backed progress store
```

Sok sikert a tanuláshoz! (Good luck with your studies!)
