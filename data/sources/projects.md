# Hossein (Nick) Babaei — Portfolio projects

Sources: https://tntfx.io/cv#lab. Website source: `src/lib/resume-data.ts` (`91e6c49`). Checked 2026-12-15.
This is a snapshot of public portfolio content, not a verification of the reported outcomes.

## Sparrow
Mar 2026 – Oct 2026 · Continued as Jay, then JAI
A client-agnostic MCP knowledge server. Sparrow brought memory, skills, and a retrieval library into one MCP server that several AI clients could use. I retired the standalone server and continued the project through Jay and then JAI.
- 48 MCP tools across 11 domains, OAuth 2.1
- Hybrid FTS5 + sqlite-vec search, MRR 0.774 → 0.802 on 193 labeled searches
- Chunked embeddings: vector search past page one, 19 → 46 of 60 found in the top 5
- Moved to a 1 vCPU / 2 GB VPS with 13 s of downtime
Technologies: TypeScript, MCP SDK, Express, SQLite · FTS5 · sqlite-vec, ONNX / transformers.js, React 19.

## JAI
Ongoing · Runs from source
A pluggable, measurable agent harness. JAI takes the Sparrow and Jay experiments into a Mac app and a benchmark runner that share one engine. I can swap providers or tool implementations and measure how each change affects the work.
- Versioned tools behind stable contracts
- One tool loop across model providers
- Scripted benchmarks and matched-model task evaluation
Technologies: TypeScript, Node.js, Electron, React, SQLite, Harbor.

## heal.voyage
Jan 2026 – ongoing · Coming-soon page live
Broker-first health-tourism SaaS for Türkiye. Brokers arrange care for foreign patients, found through a public, SEO-indexed doctor and hospital directory. Rewritten from scratch as a monorepo, with schemas, core logic and i18n kept free of Next, DOM and React Native so a mobile app can reuse them.
- 4 locales including RTL (en, tr, ru, ar)
- Statically rendered directory, one URL per doctor and hospital
- Shared broker pool and an 8-stage case pipeline
Technologies: Next.js 16, tRPC 11, Firestore, Zod 4, next-intl, Turborepo.

## Kryptonite
2021 · restarted Mar 2026 · Paper trading
A reactive grid-trading bot. Watches price and fires a market order when a grid line is crossed — no resting orders on the exchange. SQLite is the source of truth and bots auto-resume after restarts. Now retargeting gold.
- Backtests run the real engine on 4 months of Binance 1-minute candles
- Per-level state machine ended zero-profit buy/sell churn
- Broker behind a swappable interface (eToro → KuCoin)
Technologies: TypeScript, Fastify 5, tRPC 11, SQLite · Drizzle, React 19, Vitest.

## Curriculum Advances
EdTech · Mar 2025 – May 2025 · Freelance
An educational platform designed to teach essential skills while capturing students' attention, built with modern web technologies and real-time features.
Technologies: TypeScript, Next.js, Firebase, PostgreSQL, React.

## SETT — Slides Management
Productivity · Oct 2024 – Jan 2025 · Freelance
A platform for accessing and managing personalized collections of slides, helping users browse materials tailored to support faster, data-driven decisions.
Technologies: TypeScript, React, Next.js, Firebase, PostgreSQL.

## AutoApp
Automotive
Tech lead responsible for picking the tech stack, interviewing team members, service design, application architecture, server setup, and stakeholder communication.
Technologies: TypeScript, React, JavaScript, Node.js.

## EHR System
Healthcare
Electronic Health Records system for a private clinic enabling doctors and patients to access health records based on strict role-based access control.
Technologies: TypeScript, React, Node.js, PostgreSQL.

## Insurance Loyalty System
FinTech
Full-stack loyalty platform for an insurance company enabling administrators to create complex and flexible reward conditions.
Technologies: TypeScript, React, Node.js, JavaScript.
