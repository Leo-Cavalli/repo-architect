# 🏛️ Repo Architect — Clean Architecture, Deep Modules, Fitness Functions & Dual-Axis Guardian (`repo-architect` v1.5.4)

> 🇺🇸 **English** | [🇧🇷 Leia em Português](./README.pt-BR.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Version: 1.5.4](https://img.shields.io/badge/Version-1.5.4-cyan.svg)](./package.json)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero-emerald.svg)](#)
[![5-Skill Ecosystem](https://img.shields.io/badge/Ecosystem-architect_%2B_builder_%2B_visualizer_%2B_refactor_%2B_security-purple.svg)](https://github.com/Leo-Cavalli/repo-visualizer)

**Stop AI coding agents from degrading your software architecture over time.**  
`repo-architect` is a **zero-dependency Open Source Architectural Governance Skill** for AI Agents (Google Antigravity, Gemini CLI, Claude Code, Cursor, Windsurf, Cline). It enforces **Clean Architecture, Deep Modules (Ousterhout), SOLID Encapsulation, Type-Driven Guardrails, Project Fitness Functions (`.arch-fitness.json`), optional `i18n` & `Security by Design` profiles, and Dual-Axis CLI auditing** (`check_arch_rules.cjs`).

---

## 🤝 The 5-Skill AI Engineering Ecosystem

`repo-architect` works standalone or as part of a decoupled 5-piece governance loop:

```text
┌─────────────────────┐   ┌─────────────────────┐   ┌─────────────────────┐   ┌─────────────────────┐   ┌─────────────────────┐
│  1. repo-architect  │   │   2. repo-builder   │   │  3. repo-visualizer │   │   4. repo-refactor  │   │   5. repo-security  │
│ (BUILD PREVENTION)  │ → │ (WRITE-TIME INDEX)  │ → │  (VISUAL C4/arc42)  │ → │ (SURGICAL REFACTOR) │ ↔ │  (OWASP/LLM AUDIT)  │
├─────────────────────┤   ├─────────────────────┤   ├─────────────────────┤   ├─────────────────────┤   ├─────────────────────┤
│ • Check-Before-New  │   │ • @arch:* metadata  │   │ • C4, ERD, UML      │   │ • Risk Waves W0-W3  │   │ • 7 Static Scanners │
│ • C3 Layers & SOLID │   │ • Incremental sync  │   │ • arc42 + PDF EN/PT │   │ • Blast Radius      │   │ • STRIDE & Kerckhoff│
│ • .arch-fitness.json│   │ • Up to 90% fewer   │   │ • Standalone Prompt │   │ • Char. Tests       │   │ • Standalone Prompt │
│ • i18n & Security   │   │   context tokens    │   │   & manifest JSON   │   │ • Green/Yellow/Red  │   │   + CLI Nudge Hint  │
└─────────────────────┘   └─────────────────────┘   └─────────────────────┘   └─────────────────────┘   └─────────────────────┘
```

- **[`repo-architect`](https://github.com/Leo-Cavalli/repo-architect)** — Preventive rules + Dual-Axis CLI + `.arch-fitness.json` + optional `i18n` & `Security by Design`
- **[`repo-builder`](https://github.com/Leo-Cavalli/repo-builder)** — Ultra-light write-time `@arch:*` metadata
- **[`repo-visualizer`](https://github.com/Leo-Cavalli/repo-visualizer)** — Interactive C4/ERD/UML/arc42 Dashboard (EN / PT-BR) + standalone LLM Prompt Builder
- **[`repo-refactor`](https://github.com/Leo-Cavalli/repo-refactor)** — On-demand safe surgical refactoring for medium/large codebases
- **[`repo-security`](https://github.com/Leo-Cavalli/repo-security)** — On-demand autonomous OWASP Web/LLM/Supply-Chain auditor & STRIDE Threat Modeling

---

## 🏛️ The 5 Non-Negotiable Pillars

1. **🔍 Pillar 1 — Check-Before-Create, SSOT & Type-Driven Guardrails:**
   - Reuse existing UI components, utilities, and domain services before creating duplicates.
   - Keep business aggregations as Single Source of Truth (Tier 3) and eliminate silent defaults on critical parameters (e.g., `currency`, `locale`, `tenantId`).
   - Centralize `process.env.*` reads in a validated `env` module.
2. **📐 Pillar 2 — Strict Dependency Direction (C3 Topological Layers):**
   - `Tier 1 (Screens)` → `Tier 2 (UI Widgets)` / `Tier 3 (Domain Services & Adapters)` → `Tier 4 (Interfaces & Abstract Entities)` / `Tier 5 (Database)`. Screens never query the database directly.
3. **🛡️ Pillar 3 — Deep Modules (Ousterhout), Private-First Encapsulation & SOLID:**
   - Default to `private`/`protected` fields, apply Dependency Inversion (`interface` + `Adapter`) for external APIs, and pass Ousterhout's **Deletion Test** (avoid shallow pass-through wrappers).
4. **📂 Pillar 4 — Anti-"God File" (SRP), `.env.example` Contract & Triple ADR Filter:**
   - Keep files cohesive (< 300 lines), document every `process.env.*` variable in `.env.example`, and log ADRs in `doc/architecture/09_architecture_decisions.md` only when hard to reverse, non-obvious, and involving real trade-offs.
5. **🗄️ Pillar 5 — Explicit Relational Integrity (ERD):**
   - Every foreign key column (`*Id` / `*_id`) must declare an explicit relation (`@relation`, `FOREIGN KEY ... REFERENCES`, `.references()`).

---

## ⚖️ Dual-Axis CLI Validator, Fitness Functions & Optional Profiles (`v1.4.0`)

`check_arch_rules.cjs` isolates two independent scores and supports **`--json`** output for CI pipelines and `repo-refactor`:

- **🏛️ AXIS 1 — Structural Health:** C3 layer violations, OOP encapsulation, shallow modules, God files (>300 lines), unused UI components, orphan FKs, `.env.example` contract, and custom **`.arch-fitness.json`** rules.
- **🏷️ AXIS 2 — Semantic Compliance (`@arch` vs. Real Code):** `@arch:*` coverage, role drift, missing `@arch:external` on adapters, and `pending`/`modified` tags awaiting sync.

### 🛡️ Project Fitness Functions (`.arch-fitness.json`), Optional `i18n` & `Security by Design` Profiles
Add `.arch-fitness.json` at your repository root to enforce domain invariants (multi-currency, multi-language `i18n`, multi-tenant, security):

```json
{
  "rules": [
    {
      "id": "no-hardcoded-currency-ui",
      "severity": "ERROR",
      "include": ["src/app/**/*.tsx", "src/components/**/*.tsx"],
      "exclude": ["**/__tests__/**"],
      "forbiddenPattern": "formatCents\\([^,\\n]+,\\s*'(BRL|USD|CNY|EUR|TWD)'\\s*\\)",
      "message": "Never hardcode a literal currency in UI. Pass dynamic currency or reportingCurrency."
    },
    {
      "id": "no-hardcoded-locale-ui",
      "severity": "ERROR",
      "include": ["src/app/**/*.tsx", "src/components/**/*.tsx"],
      "exclude": ["**/__tests__/**"],
      "forbiddenPattern": "(toLocaleDateString|toLocaleString|NumberFormat|DateTimeFormat)\\(\\s*['\"]pt-BR['\"]",
      "message": "Never hardcode 'pt-BR' in multi-language UI. Use the active user locale."
    }
  ]
}
```

- **Optional `i18n` Profile:** enforces typed JSON dictionaries (`src/messages/<locale>.json`) with 100% key parity tests, **SSR-authoritative dictionary hydration** (`initialMessages`), **zero display copy in Tier 3 data engines**, stable domain error codes (`ERR_*`), and zero per-string `@arch` bloat.
- **Optional `security` (*Security by Design*) Profile (`v1.5.1`):** 8 ultra-light build-time rules + standalone conditional pre-design alignment check (compatible with `CLAUDE.md`, `GEMINI.md`, `AGENTS.md`): Zod + `.max()` on external inputs, authoritative server-side auth on every private API route, zero dangerous sinks, HMAC + `timingSafeEqual` on webhooks, magic-byte/anti-ReDoS upload checks, *Zero-Slop-Squatting* native-first dependencies, **Modern Auth & Session (NIST 800-63B — MFA TOTP / Passkeys WebAuthn, Refresh Token Rotation)**, and **Post-Login Containment (OWASP API4 — Rate Limit & Concurrency Limit keyed by `userId`/tenant, DB `statement_timeout`, Step-Up AAL2)**. For deep OWASP/LLM/API4 auditing and STRIDE Threat Modeling, pair optionally with **[`repo-security`](https://github.com/Leo-Cavalli/repo-security)**.

---

## 🚀 Installation

### Option 1: Via `npx skills` (Recommended)
```bash
npx skills add Leo-Cavalli/repo-architect
```

### Option 2: Via `git clone`
```bash
# Google Antigravity / Cursor / Windsurf / standard .agents
git clone https://github.com/Leo-Cavalli/repo-architect.git ~/.agents/skills/repo-architect

# Gemini CLI
git clone https://github.com/Leo-Cavalli/repo-architect.git ~/.gemini/skills/repo-architect
```

---

## 💻 Running the CLI Validator (`v1.5.4`)

```bash
# Token-optimized Dual-Axis audit (hides INFO noise by default; pass --verbose for all INFO)
node ~/.agents/skills/repo-architect/scripts/check_arch_rules.cjs /path/to/your/repo

# Fast pre-commit diff mode + opt-in AI Slop Detector + CI exit gate
node ~/.agents/skills/repo-architect/scripts/check_arch_rules.cjs /path/to/your/repo --changed --slop --fail-on error

# Audit repository bootstrap governance (.git + .arch-fitness.json) even before code exists
node ~/.agents/skills/repo-architect/scripts/check_arch_rules.cjs /path/to/your/repo --bootstrap

# Machine-readable compact JSON output (CI / repo-refactor integration)
node ~/.agents/skills/repo-architect/scripts/check_arch_rules.cjs /path/to/your/repo --json
```

- **Mandatory Repository Bootstrap Governance (`v1.5.4`):** automatically warns (`missing-git-init` / `missing-arch-fitness`) on any real project (containing `package.json`, `pyproject.toml`, `Cargo.toml`, `go.mod`, or `pom.xml`, or explicitly via `--bootstrap`) missing `.git` or `.arch-fitness.json`, ensuring AI agents initialize Git and deterministic fitness gates on Slice 1.
- **Opt-in AI Slop Detector (`--slop` or `"slopCheck": true` in `.arch-fitness.json`):** flags empty `catch {}`, `any` / `@ts-ignore` escape hatches, and forgotten `console.log()` in production code with **0 LLM tokens**.
- **Justified Suppression (`ignoredFindings` in `.arch-fitness.json`):** silence audited exceptions with a mandatory `reason`.
- **Opt-in Fresh-Eyes Diff Review (`references/fresh-eyes-review.md`):** progressive-disclosure protocol (never auto-invoked) for an independent read-only subagent review of large diffs when explicitly requested by the developer.

---

## 📄 License

Distributed under the **MIT License**. See [LICENSE](./LICENSE).
