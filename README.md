# DegenStudios Calls Bot

Autonomous Discord bot for Solana memecoin calls with strict filtering, persisted tracking, and DegenStudios-branded ATH reports.

## What This Build Does

- Polls Birdeye new listings 24/7
- Pulls token metadata, market overview, and security signals
- Applies strict configurable filters aimed at quality over quantity
- Posts a Discord call with:
  - contract address
  - market cap
  - volume
  - token logo
  - token description
  - token website
  - buttons for Terminal, GMGN, and Axiom
- Tracks every called token and posts an ATH report every 30 minutes
- Uses a local SQLite database so the VPS can restart without losing tracked calls

## Important Reality Check

No filter stack can honestly guarantee a `0%` rug rate. What this bot does is aggressively reduce risk by rejecting tokens that still have common danger markers:

- mint authority enabled
- freeze authority enabled
- honeypot signal
- transfer taxes / fee configs
- mutable metadata
- concentrated ownership
- weak liquidity
- weak early volume / wallet participation
- missing website / description / logo

That means fewer calls, which is exactly what you asked for.

## Research-Backed Criteria Direction

The default thresholds in `.env.example` are intentionally strict because the goal is early but not reckless:

- Age floor: wait a few minutes before calling so the bot can observe actual participation instead of blind first-block exposure.
- Liquidity floor: very low liquidity launches are easier to manipulate and exit against.
- Volume + buy-count floor: a token should already show real trading activity, not just one or two large swaps.
- Unique-wallet floor: helps reject activity concentrated in too few wallets.
- Holder concentration caps: large top-holder, owner, creator, or update-authority concentrations raise dump risk.
- Hard safety gates: no mint authority, no freeze authority, no honeypot flag, no transfer tax.
- Metadata quality gates: require a logo, website, and description by default for better legitimacy screening.

These choices line up with current Birdeye security criteria and Solana rug-pull research.

## Environment

Copy `.env.example` to `.env` and fill in:

```bash
DISCORD_TOKEN=
DISCORD_CALLS_CHANNEL_ID=
DISCORD_ATH_CHANNEL_ID=
BIRDEYE_API_KEY=
```

You can tune all filters directly in `.env` without touching code.

## Run Locally

```bash
npm install
npm run build
npm run dev
```

## VPS Deployment

Recommended flow on a Linux VPS:

1. Install Node.js 24.
2. Clone the project.
3. Create `.env`.
4. Run `npm install`.
5. Run `npm run build`.
6. Start with a process manager such as `pm2`:

```bash
pm2 start dist/index.js --name degencalls
pm2 save
pm2 startup
```

## Notes On Discord UX

- Discord does not provide native tap-to-copy buttons for arbitrary text in embeds. The closest reliable behavior is rendering the CA in inline code so it is easy to select on desktop and long-press on mobile.
- The current build does that.

## Current Data Stack

- Birdeye new listings: `GET /defi/v2/tokens/new_listing`
- Birdeye overview: `GET /defi/token_overview`
- Birdeye security: `GET /defi/token_security`
- Birdeye metadata: `GET /defi/v3/token/meta-data/single`

## Recommended Next Upgrade

Add a second risk source such as Rugcheck before a token is posted, then require both Birdeye and Rugcheck to pass.
"# degencalls" 
