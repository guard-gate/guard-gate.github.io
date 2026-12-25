# Launch counter (عدّاد فتح اللعبة)

Every game Youssef ships carries this counter. It answers one question the stores cannot:
**how many devices actually installed and opened the game** — Telegram shows no download
count, and itch views/plays/downloads are not people.

## What it counts

One count per device or browser, on the **first launch only**. A repeat launch on the same
phone/browser does not count again. The marker is a key in `localStorage`
(`mz_lc_<game-key>`), written only after the ping succeeds, so an offline first launch
counts on the next online launch instead of being lost.

Known limit: clearing site data or reinstalling the app wipes the marker, so that device
counts again. The number therefore reads "installs that opened the game at least once".

## Service

[abacus.jasoncameron.dev](https://abacus.jasoncameron.dev) — no account, no key, CORS `*`,
counters created on first hit.

- Increment: `https://abacus.jasoncameron.dev/hit/mazzix/<game-key>` → `{"value":N}`
- Read total: `https://abacus.jasoncameron.dev/get/mazzix/<game-key>` → `{"value":N}`
  (`{"error":"Key not found"}` until the first launch)

## Add it to a new game (one line, before `</body>`)

```html
<script>(function(){try{var s=document.createElement("script");s.src="https://guard-gate.github.io/counter.js?g=GAMEKEY";s.async=true;s.onerror=function(){};document.head.appendChild(s);}catch(e){}})();</script>
```

`GAMEKEY` is the game's slug: lowercase letters, digits, dashes. Arabic and English builds of
the same game share one key when they are the same product; a separate build that is its own
product gets its own key. Current keys: `guard-gate`, `guard-gate-en`, `taameya-ar`,
`taameya-en`, `kadab`, `moroor`, `sais`.

## Rules it must keep

- Loaded `async`, after the game's own code: it must never delay first paint or gameplay.
- Wrapped in try/catch, `onerror` swallowed, `fetch` rejection swallowed: a failed ping is
  silent and never surfaces to the player.
- Offline: skipped (`navigator.onLine === false`) and retried on a later launch, so offline
  play is untouched.
- No new permissions: it is an ordinary HTTPS request from the page/WebView. The APKs already
  hold `INTERNET` for their update check.
- The logic lives in `counter.js` only, so changing it (service, dedupe rules) never requires
  touching a game again.

## Where the numbers surface

`mygames/feed.json` (the ألعابي dashboard) carries the totals. The collector that owns that
file reads `<read-url>` per game and writes it as `launches`.
