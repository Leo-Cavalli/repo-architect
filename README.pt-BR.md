# 🏛️ Repo Architect — Clean Architecture, Deep Modules, Fitness Functions & Auditoria de Eixo Duplo (`repo-architect` v1.5.4)

> [🇺🇸 Read in English](./README.md) | 🇧🇷 **Português (BR)**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Version: 1.5.4](https://img.shields.io/badge/Version-1.5.4-cyan.svg)](./package.json)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero-emerald.svg)](#)
[![Ecossistema 5 Skills](https://img.shields.io/badge/Ecosystem-architect_%2B_builder_%2B_visualizer_%2B_refactor_%2B_security-purple.svg)](https://github.com/Leo-Cavalli/repo-visualizer)

**Impeça que a IA degrade a arquitetura do seu projeto ao longo do tempo.**  
O `repo-architect` é uma **Skill Open Source sem dependências externas** para Agentes de IA (Google Antigravity, Gemini CLI, Claude Code, Cursor, Windsurf, Cline). Ele atua preventivamente enquanto a IA programa aplicando **Clean Architecture, Deep Modules (Ousterhout), SOLID, Amarras de Tipo, *Fitness Functions* (`.arch-fitness.json`), Perfis opcionais `i18n` e `Security by Design` e Validador CLI Dual-Axis (`check_arch_rules.cjs`)**.

---

## 🤝 Ecossistema Completo de 5 Skills para Engenharia com IA

- **[`repo-architect`](https://github.com/Leo-Cavalli/repo-architect)** — Prevenção, 5 Pilares, `.arch-fitness.json`, Perfis `i18n` / `Security by Design` e Validador CLI Dual-Axis (`--json`).
- **[`repo-builder`](https://github.com/Leo-Cavalli/repo-builder)** — Anotação ultra-leve `@arch:*` em tempo de escrita + estado incremental.
- **[`repo-visualizer`](https://github.com/Leo-Cavalli/repo-visualizer)** — Dashboard Visual C4/DER/UML/arc42 bilíngue (`EN` / `PT-BR`) + Gerador Standalone de Prompt LLM.
- **[`repo-refactor`](https://github.com/Leo-Cavalli/repo-refactor)** — Refatoração cirúrgica segura sob demanda em Ondas (`W0`–`W3`) com Testes de Caracterização e Fronteiras de Autonomia.
- **[`repo-security`](https://github.com/Leo-Cavalli/repo-security)** — Auditor autônomo OWASP Web/LLM/Supply-Chain sob demanda, Threat Modeling STRIDE e Prompt Standalone de Remediação.

---

## 🏛️ Os 5 Pilares Inegociáveis

1. **🔍 Pilar 1 — Check-Before-Create, SSOT & Amarras de Tipo:** reutilizar componentes/serviços antes de criar novos, centralizar regras críticas na Tier 3, proibir *defaults* silenciosos em parâmetros críticos (`currency`, `locale`, `tenantId`) e centralizar `process.env.*`.
2. **📐 Pilar 2 — Lei da Direção das Dependências (Camadas C3):** fluxo unidirecional `Tier 1 (Screens)` → `Tier 2 (UI)` / `Tier 3 (Services & Adapters)` → `Tier 4 (Interfaces)` / `Tier 5 (Database)`.
3. **🛡️ Pilar 3 — Deep Modules (Ousterhout), Encapsulamento (*Private-First*) & SOLID:** campos `private`/`protected` por padrão, DIP para serviços externos e **Teste de Deleção** contra *Shallow Modules*.
4. **📂 Pilar 4 — Anti-"God File" (SRP), Contrato `.env.example` & Filtro Triplo de ADRs:** arquivos coesos (< 300 linhas), variáveis de ambiente documentadas e ADRs no Capítulo 09 do arc42 apenas para decisões de alto impacto.
5. **🗄️ Pilar 5 — Integridade Relacional Explícita no Banco (DER):** toda chave estrangeira (`*Id` / `*_id`) deve declarar relação explícita (`@relation`, `REFERENCES`, `.references()`).

---

## ⚖️ Validador CLI de Eixo Duplo, Economia de Tokens & Perfis Opcionais (`v1.5.4`)

O `check_arch_rules.cjs` separa **Eixo 1 (Saúde Estrutural + `.arch-fitness.json`)** e **Eixo 2 (Aderência Semântica `@arch`)**, agora ocultando `INFO` por padrão (reduzindo em >95% os tokens no `stdout`) e com flags opcionais de pré-commit/CI:

```bash
# Auditoria enxuta (oculta INFO por padrão; passe --verbose para listar tudo)
node ~/.agents/skills/repo-architect/scripts/check_arch_rules.cjs /caminho/do/seu/projeto

# Modo pré-commit (--changed) + Detector opt-in de AI Slop (--slop) + CI gate (--fail-on)
node ~/.agents/skills/repo-architect/scripts/check_arch_rules.cjs /caminho/do/seu/projeto --changed --slop --fail-on error

# Auditar governança de bootstrap (.git + .arch-fitness.json) mesmo antes de existir código
node ~/.agents/skills/repo-architect/scripts/check_arch_rules.cjs /caminho/do/seu/projeto --bootstrap

# Saída JSON compacta (para CI ou repo-refactor)
node ~/.agents/skills/repo-architect/scripts/check_arch_rules.cjs /caminho/do/seu/projeto --json
```

- **Governança Obrigatória de Bootstrap (`v1.5.4`):** emite aviso automático (`missing-git-init` / `missing-arch-fitness`) em qualquer projeto real (com `package.json`, `pyproject.toml`, `Cargo.toml`, `go.mod` ou `pom.xml`, ou via `--bootstrap`) sem `.git` ou `.arch-fitness.json`, garantindo que agentes de IA inicializem Git e travas determinísticas já na Fatia 1.
- **Detector opt-in de AI Slop (`--slop` ou `"slopCheck": true`):** flagra `catch {}` vazios, `as any` / `@ts-ignore` e `console.log()` em produção com **0 tokens de LLM**.
- **Supressão Justificada (`ignoredFindings`):** silencie exceções auditadas no `.arch-fitness.json` exigindo `reason`.
- **Fresh-Eyes Diff Review (`references/fresh-eyes-review.md`):** protocolo 100% opt-in (nunca disparado sozinho) para revisão independente do `git diff` via subagente quando o usuário solicitar.

### Perfil Opcional `i18n` (Multi-Idioma)
Ativado apenas quando o projeto declara suporte multi-idioma:
- Dicionários JSON tipados como SSOT (`src/messages/<locale>.json`) validados por Teste Fitness de paridade 100% de chaves;
- **Hidratação SSR → Client (`initialMessages`):** o Server Layout raiz passa o dicionário ativo ao `LocaleProvider` client, evitando chaves cruas por dessincronização de HMR/bundle;
- **Zero Display Copy em Engines de Dados (Tier 3):** motores retornam IDs/enums estáveis (`UNCATEGORIZED_ID`, `UNCLASSIFIED`, `INCOME`, `SURPLUS`) traduzidos apenas na camada de UI;
- Erros de domínio (Tier 3) retornados como códigos estáveis (`ERR_*`), nunca frases hardcoded;
- Regra `.arch-fitness.json` bloqueando `'pt-BR'` hardcoded na UI sem inflar tags `@arch` no `repo-builder`.

### Perfil Opcional `security` (*Security by Design* durante a Construção — `v1.5.1`)
8 guardrails curtos e ultra-leves + alinhamento condicional pré-código 100% autônomo (compatível com `CLAUDE.md`, `GEMINI.md`, `AGENTS.md`):
- Todo input externo validado com Zod + `.max()`;
- Toda rota privada `/api/*` exige autenticação autoritativa no servidor (nunca confiar apenas em middleware);
- Zero sinks perigosos (`eval`, `new Function`, `sql.raw`, `dangerouslySetInnerHTML` não auditado);
- Webhooks externos com HMAC-SHA256 + `crypto.timingSafeEqual` + janela anti-replay;
- Uploads com *magic bytes*, anti-ZIP-bomb e anti-ReDoS;
- ***Zero-Slop-Squatting***: preferir APIs nativas antes de adicionar pacotes externos;
- **Identidade & Sessão Moderna (NIST 800-63B):** MFA (TOTP ou Passkeys/WebAuthn vinculadas ao domínio), *Refresh Token Rotation* com detecção de reuso e cookies `HttpOnly; Secure; SameSite`;
- **Contenção Pós-Login (OWASP API4):** Rate Limit e limite de concorrência por **`userId`/tenant** (nunca apenas IP), cotas/tetos em lotes/IA, `statement_timeout` no banco e *Step-Up Auth* (`AAL2`). Para auditoria profunda e STRIDE, combine opcionalmente com **[`repo-security`](https://github.com/Leo-Cavalli/repo-security)**.

---

## 🚀 Como Instalar

```bash
# Via npx skills (Recomendado)
npx skills add Leo-Cavalli/repo-architect

# Ou via git clone
git clone https://github.com/Leo-Cavalli/repo-architect.git ~/.agents/skills/repo-architect
```

---

## 📄 Licença

Distribuído sob a licença **MIT**. Veja [LICENSE](./LICENSE).
