# STYX site

Private payments on Elysium. Static HTML/CSS/ES modules, three read-only Vercel functions, no build step, no dependencies.

## Pages
- `/` home: a wordless 9.6 s intro (once per visit; `?intro` replays it, `?nointro` skips it, a click skips it), then the engraved river hero (live canvas: drifting water, ferry with a flickering lantern, sinking notes, stars, shooting star), and the waterline wordmark rippling. Below it:
  - live strip
  - the pinned dive (the sentence sinks through the waterline into stripes, then hashes)
  - 01 what the chain sees
  - 02 how a payment crosses (sticky animated stage)
  - marquee
  - 03 pay links (real link and QR)
  - 04 payroll
  - 05 made for (horizontal pinned track)
  - 06 the river (live vault transactions)
  - 07 above and below
  - 08 why not just
  - 09 the ferry (hour dial)
  - 10 built on
  - 11 status
  - 12 words
  - 13 questions
  - marquee
  - closing scene

  Also on the home page: a depth gauge, rising notes, a lantern cursor and magnetic buttons. No footer.
- `/app`:
  - EIP-6963 wallet picker, which adds or switches to Elysium (chain 99901).
  - HYPE and USDC balances, read through the wallet.
  - **Request:** a pay link with a QR code.
  - **Pay:** opens a link, checks the network and balance, needs a public-settlement acknowledgement, sends HYPE or USDC, waits for the receipt, then downloads a PNG receipt.
  - **Payroll:** checks a CSV (addresses, amounts, duplicates), totals it, downloads a clean CSV, and pays line by line.
  - Live vault card.
- `/docs`: 14 sections with a sticky contents list, copy buttons and the live block number.
- `404`: the ferry adrift.
- `<title>` is `STYX` on every page. The favicon is a transparent SVG that switches between indigo and warm white with light/dark mode, with transparent PNG fallbacks.

## Honest state
- The private engine (shield, cross and ashore through the Gloam vault, with browser proofs and our relay) is **not built**. The app says on every screen that payments settle as normal public Elysium transfers.
- The ferry (hourly payouts) is described as "after launch". There are no numbers until the coin exists.
- The CA shows only when `STYX_CA` is set. Until then the site shows the anti-scam line.

## Environment (Vercel → Settings → Environment Variables; all optional)
| Variable | What it does |
|---|---|
| `STYX_CA` | 0x token address; shows the CA pill with copy, explorer and trade buttons |
| `STYX_X` | https://x.com/handle |
| `STYX_TRADE` | https link to the Montra pool page |
| `STYX_FERRY=1` | dial copy switches to "to the next crossing" |
| `STYX_ENGINE=1` | reserved for when the engine ships |
| `RPC_URL` | own Elysium RPC (the public Conduit RPC rate-limits batched getLogs) |

## API
- `/api/status`: block, gas, vault `nextIndex()` notes, vault HYPE (native + WHYPE) and USDC. One batched RPC call, 5 s edge cache.
- `/api/feed`: one `eth_getLogs` on the vault over the last 3M blocks (falls back to the deploy block), grouped by transaction, newest 8, with block times. 10 s cache.
- `/api/config`: env above, validated.

## Verified against the real chain (2026-12-01, from the browser)
- **Chain and RPC:** chain id 0x1863d. Head block ~14.63M, about 100 ms per block. Gas 0.50 gwei.
- **Vault:** `nextIndex()` = 124 notes, 11.25 HYPE, 17.06 USDC. 138 transactions / 199 logs since block 3,248,495.
- **Logs:**
  - A full-range `eth_getLogs` works.
  - Batches of six getLogs hit the rate limit (-32017), so the feed uses single calls.
  - The deployed vault's event topics differ from `@cloakely/sdk` 0.9.2's ABI. The feed therefore reads all vault logs and groups them by transaction.
- **Explorer links:** `https://elysium.kinetiq.xyz/tx/<hash>` and `/address/<addr>`.

## Local
`STYX_FIXTURE=$PWD/dev/fixture node dev/server.cjs` serves on :8840 with that recorded snapshot. Leave `STYX_FIXTURE` unset to hit the RPC live; it is blocked from the build sandbox. `dev/` is in `.vercelignore`.

QA (`dev/tour.cjs`) checks every page at 1440 and 390 for console errors, element overflow and broken images, and clicks every button. It passes clean.

## Deploy (not done; waiting for the go-ahead)
New GitHub repo → upload root, `api/`, `assets/*` → import in Vercel. No build command; output is the repo root.
