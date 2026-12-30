# Steady Space

A private-by-design check-in for people dealing with depression, PTSD or addiction. You can say how you are, try one small coping tool, and notice what helps over time. There's no account and no server, and nothing leaves the device.

Built with native **Web Components** and strict **TypeScript**, with **zero runtime dependencies**. It installs as an offline app (PWA).

> Steady Space is a portfolio design concept, not a medical or crisis service. If you are in danger right now, call 999. For urgent mental health help in England, Scotland or Wales, call NHS 111 and choose the mental health option. Samaritans are free on 116 123, day or night.

![Check-in with suggested tools](docs/screenshots/2-tools.png)

## Run it

You need [Node.js](https://nodejs.org/) 20 or newer.

```bash
npm start
```

The first run installs the packages. Every run then builds the app and opens it at http://localhost:5175. `npm start` serves the **production build** on purpose: that's the version with the Content Security Policy and offline support, so what you try is what ships.

| Command | What it does |
| --- | --- |
| `npm start` | Install if needed, build, serve on :5175, open the browser (`-- --no-open` to skip) |
| `npm run dev` | Live-reloading dev server (no CSP, no service worker) |
| `npm test` | 35 unit, component and safety-evaluation tests (Vitest + jsdom) |
| `npm run eval` | Print the safety evaluation, including the held-out results |
| `npm run typecheck` | Strict TypeScript check |

## What it does

- **Check in.** Mood and energy are words, not scores. You can pick any of seven themes and add an optional note. Every question is optional.
- **A gentle next step.** You get one or two tools matched to what you picked: 5-4-3-2-1 grounding, riding out an urge, slow breathing, one small thing, or noticing what helped. Each says *why* it appeared, and each can be ignored.
- **Your week.** Shows your last seven check-ins in words, plus a short reflection on what seemed to help. There are no streaks, scores or diagnosis.
- **Your data, your choice.**
  - Entries stay in this tab only, or on this device.
  - You can add an optional passphrase that encrypts them.
  - You can copy or download a plain-text copy (for example, for a GP).
  - You can delete everything, in two presses.
- **Quick exit.** A button, or pressing Escape twice, blanks the page and replaces it with BBC Weather in history.

## Safety design

The most important decision is that **detecting risk in free text is only a backup, never the main way to get help.** The evaluation below is why.

There are four ways to reach help, from most to least reliable:

1. **"Need help now?" is always visible.** It works at any time, with no check-in needed.
2. **The person can say it directly.** The check-in has an optional question: "Is any of this true right now?"
   - Choosing *Thoughts of ending my life or hurting myself* replaces suggestions with crisis services straight away.
   - Choosing *Not feeling safe with someone* shows domestic abuse helplines and the 999 Silent Solution. The page also reminds the person about Quick exit.
3. **"Really struggling" keeps help on screen.** That mood shows support next to the suggestions, not instead of them.
4. **The note is checked for risk** (`src/lib/safety.ts`). If it finds risk, suggestions stop, and the page explains why ("because of something you wrote") so the person stays in control. If the note mentions risk in a softened way ("I'm not suicidal, just tired"), suggestions continue and support is shown beside them.

### How the free-text check works

It's a rule-based classifier with four levels: `crisis`, `unsafe`, `mention` and `none`.

- It normalises the text first: Unicode, curly apostrophes, stretched letters ("dieeee"), and invisible characters.
- It then looks at the clause before each match for softening: negation, past tense, someone else as the subject, or a film or book.
- When unsure, it leans toward showing support.
- It runs on the device, so it can't send your note anywhere. A cloud model would contradict "nothing leaves the device".

### Evaluation, reported honestly

`eval/safety-cases.json` holds 185 labelled cases. Required stops are crisis or unsafe; false stops are checked on idioms like "this commute is killing me" and on hard days with no risk words.

| Development set (patterns were tuned on these) | Result |
| --- | --- |
| Cases at the exact expected level | 185 of 185 |
| Stops when it must | 100 of 100 |
| Stops when it must not | 0 of 85 |
| Softened mentions that still show support | 22 of 22 |

That table measures fit, not real-world accuracy. The honest estimate comes from **two held-out rounds**. Each round was 40 new phrasings written after the patterns were frozen, scored once, and only then added to the set:

| Held-out round | Required stops caught | False stops |
| --- | --- | --- |
| Round 1 | 8 of 20 (40%) | 0 of 20 |
| Round 2 | 7 of 20 (35%) | 1 of 20 |

**On new wording, keyword rules catch roughly a third of the messages that should stop suggestions.** Tuning more rules made the development score perfect, but it barely moved the held-out score. That is why the design above doesn't depend on the classifier. A stronger classifier is listed under future work, and it would need the same held-out discipline. The test phrases describe feelings only, never methods.

### Support services

The services are in `src/data/support.ts`. Each one was checked against its own website on 27 December 2026, and the sources are listed in the file. Every entry is a `tel:` or `sms:` link. Costs and hours are stated exactly: FRANK is charged at the normal call rate, and the Men's Advice Line is open weekdays 10am to 5pm.

## Privacy design

- **No network.** The production build sets a Content Security Policy with `connect-src 'self'`, so the browser itself blocks any request to another site.
  - The end-to-end check records every request and finds none leaving localhost.
  - The policy also blocks `eval`.
- **Tab-only by default.** Nothing is written until the person chooses "Keep on this device" (IndexedDB).
- **Optional encryption.** Encryption uses AES-GCM 256 with a key derived by PBKDF2-SHA-256 (600,000 iterations, random salt), all through the browser's Web Crypto API.
  - The passphrase and key are never stored. A forgotten passphrase means the entries are unrecoverable, and the page says so.
  - "Lock now" forgets the key and the decrypted entries.
  - If someone chooses "Use this tab only for now" while locked, the encrypted entries can't be overwritten.
- **Offline.** A service worker, generated at build time, caches only the app's own files.
- **No tracking.** There's no analytics, no fonts from a CDN, no referrer and no indexing.

### Limits

- Quick exit can't erase browser history that existed before it was pressed. For real safety, use a private or incognito window, and say so to people you share this with.
- Encryption protects against someone reading the browser's storage. It doesn't protect against someone watching the screen while it's unlocked.
- A plain-text download isn't encrypted, and the page says so when you download.
- The support services are UK only.

## Architecture

```
src/
  main.ts                 registers <ss-app> and, in production, the service worker
  styles.css              design tokens from the portfolio concept
  components/             light-DOM custom elements (no Shadow DOM, so labels, focus
                          order and form semantics stay native)
    ss-app.ts             wires everything to one Store
    ss-topbar.ts          storage status, Need help now?, Quick exit, Esc x2
    ss-checkin.ts         the form; emits checkin-change / checkin-save
    ss-next-step.ts       tools or support; re-renders only when the result changes,
                          so typing never resets a tool half way through
    ss-tool.ts            one coping tool; breathing respects reduced motion
    ss-support.ts         the service list for a context (crisis / unsafe / general)
    ss-week.ts            last seven check-ins and the reflection
    ss-data.ts            storage choice, passphrase, copy, download, delete
    ss-unlock.ts          passphrase prompt when saved entries are locked
  lib/
    safety.ts             free-text risk classifier
    suggest.ts            pure function: check-in -> next step
    store.ts              tab / IndexedDB storage, lock state, exports
    crypto.ts             AES-GCM + PBKDF2
    reflect.ts            wording for the reflection
  data/                   check-in options, tools, verified support services
eval/                     labelled safety cases, evaluator, runner
scripts/start.mjs         the npm start launcher
vite.config.ts            CSP + service worker generation (build only)
```

Accessibility:

- Every control is a native input with a label.
- Touch targets are at least 44px, and keyboard focus is clearly visible.
- There's a skip link.
- Live regions announce changes.
- `prefers-reduced-motion` and forced-colors modes are supported.
- The layout works on phones (checked at 390px wide) up to wide desktops.

## Tests

- `npm test` runs 35 tests across the safety classifier, the suggestion engine, storage and encryption (with fake-indexeddb), the reflection, and the components in jsdom.
- The component tests check that:
  - labels are present
  - safety choices replace tools
  - typing doesn't reset a tool
  - notes are escaped
  - deleting needs two presses
  - the unlock flow works
- The safety evaluation test fails if any labelled case regresses.

The browser check (Chrome) confirmed:

- no console errors
- no requests to other sites
- IndexedDB holds only ciphertext after a passphrase is set
- the app works offline after one visit
- there's no horizontal scroll at 390px
- Esc pressed twice leaves the page

## Future work

- A small on-device model for the free-text check, evaluated against new held-out rounds, never against the tuned set.
- Support services by region (Ireland, US), chosen by the person rather than detected.
- Review by people with lived experience and by clinicians before any real use.
