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

