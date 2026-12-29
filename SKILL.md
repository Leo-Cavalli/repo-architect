---
name: repo-architect
description: Guardião de Arquitetura Limpa (Clean Architecture), Deep Modules (Ousterhout), Clean Code, SOLID, Encapsulamento OOP, Auditoria de Eixo Duplo (Estrutural vs Semântico @arch) e Prevenção de Duplicação para Agentes de IA. Use sempre que projetar, criar, refatorar ou revisar funcionalidades.
---

# Repo Architect — Guardião de Clean Code, Deep Modules & Arquitetura em Camadas

Esta skill aplica governança estrutural preventiva enquanto o Agente de IA projeta ou escreve código, trabalhando em conjunto com **`repo-builder`** (marcação `@arch:*`) e **`repo-visualizer`** (auditoria visual C4, DER, UML e arc42).

---

## 1. Os 5 Pilares Inegociáveis (Aplicar ao Escrever Código)

### Pilar 1: "Check-Before-Create", Single Source of Truth (SSOT) & Amarras de Tipo
- **Antes de criar** um novo Componente UI, Função Utilitária ou Serviço, verifique o que já existe no repositório (consulte `.arch-visualizer/arch-data.json` se existir, ou liste `src/components`, `src/utils`, `src/domain`).
- Se já existir componente ou função equivalente (ex.: `<Button />`, `<DataTable />`, `formatCurrency()`), **importe e reutilize** em vez de duplicar.
- **Fonte Única da Verdade (SSOT) no Domínio:** Nunca recalcule agregações críticas de negócio (saldos consolidados, conversões de moeda, regras fiscais ou de faturamento) inline em Telas (`Tier 1`). Centralize em uma função/serviço único de domínio (`Tier 3`) para que todas as telas herdem a mesma regra automaticamente.
- **Amarras de Tipo (*Make Illegal States Unrepresentable*):** Nunca use valores *default* silenciosos em parâmetros críticos de domínio (ex.: `currency = 'BRL'`, `timezone = 'UTC'`, `tenantId = 'default'`). Torne parâmetros transversais **obrigatórios** para que o compilador aponte todas as telas impactadas quando uma regra mudar.
- **Fonte Única de Variáveis de Ambiente (`Env`):** Centralize leituras de `process.env.*` em um módulo único validado (ex.: `src/lib/env.ts`) em vez de espalhar a mesma variável em múltiplos arquivos.
- **Orçamento de I/O por Requisição & Log Vivo:** Em páginas SSR ou rotas que compõem múltiplos serviços (`Promise.all`), nunca consulte a mesma tabela/entidade (`accounts`, `categories`, `users`) múltiplas vezes na mesma requisição — deduplique *in-flight* no repositório/container. Se houver servidor dev com log em arquivo (ex.: `.next-dev.log`), confira as últimas 20 linhas antes de encerrar a entrega para detectar erros de HMR/runtime ou latências > 2s.

### Pilar 2: Lei da Direção de Dependências (Camadas Topológicas C3)
Todo `import` deve fluir estritamente de cima para baixo entre as 5 camadas:
1. **Tier 1 (`Screens / Pages` — `src/pages/` ou `src/app/`):** Só importa de **Tier 2 (`UI Components`)** e **Tier 3 (`Domain Services / Utils`)**. *Proibido importar clientes de banco (`prisma.*`, SQL) ou SDKs externos direto na Tela.*
2. **Tier 2 (`UI Widgets` — `src/components/ui/`):** Componentes visuais puros e reutilizáveis, orientados a `props`.
3. **Tier 3 (`Domain Services, Adapters & Utils` — `src/domain/`, `src/adapters/`, `src/utils/`):** Serviços dependem de contratos da **Tier 4**; Adaptadores implementam contratos da **Tier 4** e acessam APIs externas ou a **Tier 5 (`Database`)**.
4. **Tier 4 (`Interfaces & Abstract Entities` — `src/domain/`):** Contratos (`interface`) e classes base (`abstract class`). Não dependem de camadas externas.
5. **Tier 5 (`Database Schema` — `prisma/`, `db/`):** Modelos relacionais e tabelas.

### Pilar 3: Deep Modules (Ousterhout), Encapsulamento (*Private-First*) & SOLID
- **Atributos Privados por Padrão:** Declare propriedades internas, dependências injetadas e segredos como `private` (ou `protected` em classes base). Nunca exponha 3+ atributos `public` mutáveis.
- **Deep Modules & Teste de Deleção (*Deletion Test*):** Prefira **Módulos Profundos** (interface pública pequena e limpa escondendo complexidade interna real). Antes de criar um wrapper ou camada intermediária, aplique o **Teste de Deleção**: *"Se eu deletar esta classe/camada e chamar o alvo diretamente, o código fica mais simples sem perder abstração?"* — se sim, **não crie um Módulo Raso (*Shallow Module*)**.
- **Inversão de Dependência (DIP):** Todo serviço externo (pagamentos, e-mail, storage, IA) deve possuir uma `interface` (Tier 4) implementada por um `Adapter` (Tier 3).

### Pilar 4: Padronização de Pastas, Anti-"God File" (SRP), Contrato `.env.example` & Filtro Triplo de ADRs
- Mantenha arquivos coesos (idealmente < 250 linhas). Nunca misture Tela (`Tier 1`), Componente UI Genérico (`Tier 2`) e Serviço de Domínio (`Tier 3`) no mesmo arquivo.
- **Contrato `.env.example`:** Toda variável `process.env.*` lida pelo código deve estar declarada em `.env.example` (auditado automaticamente pelo CLI).
- **Filtro Triplo de ADR (`doc/architecture/09_architecture_decisions.md`):** Só registre um ADR (Architecture Decision Record) no Capítulo 09 do arc42 se a decisão for simultaneamente: **(1) difícil de reverter**, **(2) surpreendente sem contexto** e **(3) envolver trade-offs reais**.

### Pilar 5: Integridade Relacional Explícita no Banco (DER) & Unicidade Concorrente
- Toda coluna de chave estrangeira (`*Id` ou `*_id`) em Prisma, SQL, Drizzle ou TypeORM deve declarar explicitamente sua relação (`@relation`, `FOREIGN KEY ... REFERENCES` ou `.references()`), evitando tabelas órfãs no Diagrama DER.
- **Unicidade Física Concorrente:** toda chave lógica/canônica usada em `seed` inicial ou `upsert` (`system_key`, `slug`, `external_id`, competência `year+month`) **DEVE** possuir `UNIQUE INDEX` correspondente na migration SQL (nunca confie apenas em `if (existing.length === 0)` em memória, que falha sob requisições paralelas).

---

## 2. Validador CLI de Eixo Duplo & *Fitness Functions* (`check_arch_rules.cjs`)

Após criar ou refatorar arquivos, valide **separadamente** o **Eixo 1 (Saúde Estrutural + Fitness Functions)** e o **Eixo 2 (Aderência Semântica `@arch`)** executando:

```bash
# Substitua pelo diretório onde a skill está instalada (~/.gemini/skills/ ou ~/.agents/skills/)
# Por padrão oculta ruído INFO para economizar tokens; use --verbose para listar INFO:
node "<diretorio-da-skill>/repo-architect/scripts/check_arch_rules.cjs" /caminho/do/repositorio
# Modo cirúrgico pré-commit (só arquivos alterados no git + detector opt-in de AI Slop + CI gate):
node "<diretorio-da-skill>/repo-architect/scripts/check_arch_rules.cjs" /caminho/do/repositorio --changed --slop --fail-on error
# Auditar bootstrap mesmo antes do primeiro arquivo de código (--bootstrap):
node "<diretorio-da-skill>/repo-architect/scripts/check_arch_rules.cjs" /caminho/do/repositorio --bootstrap
# Saída estruturada em JSON (para CI ou consumo por repo-refactor):
node "<diretorio-da-skill>/repo-architect/scripts/check_arch_rules.cjs" /caminho/do/repositorio --json
```

### Bootstrap Obrigatório de Novo Repositório & Travas por Projeto (`.arch-fitness.json`)
- **Regra Inegociável de Kickoff / Fatia 1 (Pré-Código & Scaffold):** Sempre que desenhar a arquitetura inicial de um projeto novo (`ARCHITECTURE.md` / árvore de pastas) ou executar o scaffold da **Fatia 1**, inclua **obrigatoriamente**:
  1. `git init` na raiz do projeto (habilita auditoria cirúrgica `--changed` e rastreabilidade por fatia);
  2. `.arch-fitness.json` na raiz do projeto declarando desde o Dia 1 as *Fitness Functions* determinísticas de fronteira (ex.: pureza de `src/domain/`, fuso horário/datas locais, multi-moeda, `i18n`, multi-tenant, tokens de tema sem cores hardcoded). Mesmo em projetos mínimos sem regras extras, declare `{"rules": []}` explicitamente.
- O `check_arch_rules.cjs` audita automaticamente o Eixo 1 e emite `WARNING` (`missing-git-init` / `missing-arch-fitness`) caso um projeto real (com manifesto `package.json`, `pyproject.toml`, `Cargo.toml`, `go.mod` ou `pom.xml`) não possua `.git` ou `.arch-fitness.json`:

```json
{
  "rules": [
    {
      "id": "no-hardcoded-currency-ui",
      "severity": "ERROR",
      "include": ["src/app/**/*.tsx", "src/components/**/*.tsx"],
      "exclude": ["**/__tests__/**"],
      "forbiddenPattern": "formatCents\\([^,\\n]+,\\s*'(BRL|USD|CNY|EUR|TWD)'\\s*\\)",
      "message": "Proibido fixar moeda literal na UI. Passe a moeda dinâmica ou reportingCurrency."
    },
    {
      "id": "no-hardcoded-locale-ui",
      "severity": "ERROR",
      "include": ["src/app/**/*.tsx", "src/components/**/*.tsx"],
      "exclude": ["**/__tests__/**"],
      "forbiddenPattern": "(toLocaleDateString|toLocaleString|NumberFormat|DateTimeFormat)\\(\\s*['\"]pt-BR['\"]",
      "message": "Proibido fixar locale 'pt-BR' na UI em projetos multi-idioma. Use o locale ativo do usuário."
    }
  ]
}
```
*(Cada regra aceita `forbiddenPattern` e/ou `requiredPattern`, `include`, `exclude`, `severity` e `message`.)*

### Perfil Opcional `i18n` (Ativar apenas em Projetos Multi-Idioma)
Quando o projeto declarar suporte multi-idioma (definido no kickoff ou `GEMINI.md`), aplique 5 guardrails leves sem inflar tags `@arch`:
1. **SSOT de Dicionários Tipados (`src/messages/<locale>.json`):** centralize toda copy de interface em arquivos JSON por locale (ex.: `pt-BR`, `en`, `zh-CN`, `es-AR`, `es-PY`) e crie um **Teste Fitness no Vitest** garantindo 100% de paridade de chaves entre todos os locales.
2. **Hidratação SSR → Client (*SSR-Authoritative Dictionary*):** em frameworks SSR (ex.: Next.js App Router), o Server Layout raiz deve passar explicitamente `initialMessages` ao `LocaleProvider` client (com `useEffect` de sincronização), impedindo chaves cruas (`namespace.key`) por dessincronização de bundle/HMR.
3. **Zero Display Copy em Engines de Dados (Tier 3):** motores de analytics, gráficos e domínio retornam IDs/enums estáveis (`UNCATEGORIZED_ID`, `UNCLASSIFIED`, `INCOME`, `SURPLUS`), delegando 100% da tradução visual para a borda de UI (Tier 1/2).
4. **Códigos de Erro no Domínio (Tier 3), nunca frases:** serviços de domínio e validadores retornam códigos estáveis (`ERR_STATEMENT_LOCKED`, `ERR_INVALID_CURRENCY`) traduzidos apenas na camada de apresentação (Tier 1/2).
5. **Zero Tags `@arch` por String:** marque apenas o módulo central de i18n (`@arch:role utility`, `@arch:tier 3`) e deixe a validação de cobertura para as *Fitness Functions* determinísticas (0 tokens extras de LLM).

### Perfil Opcional `security` (*Security by Design* durante a Construção)
Em aplicações com autenticação, dados financeiros, uploads ou IA, aplique 8 guardrails leves já na escrita de código (0 bloat de contexto):
- **Alinhamento Pré-Código (condicional):** antes de modelar login ou APIs privadas, **se** a estratégia de identidade e limites ainda não estiver definida na conversa ou nos docs do projeto (`CLAUDE.md`, `GEMINI.md`, `AGENTS.md`, `doc/architecture/`), pergunte ao usuário: (1) nível de autenticação (*Senha + 2FA TOTP*, *Passkeys/WebAuthn* ou ambos) e (2) contenção pós-login (*Rate Limit por `userId`*, cotas de escrita/IA e *Step-Up Auth AAL2*).
1. **Validação com Teto:** todo input externo (API, upload, texto livre) validado com Zod + `.max(...)` explícito;
2. **Auth Autoritativa no Servidor:** toda rota privada (`/api/*`) chama helper de autenticação server-side (nunca confiar apenas em middleware);
3. **Zero Sinks Perigosos:** proibir `eval()`, `new Function()`, `sql.raw()`, `.innerHTML =` e `dangerouslySetInnerHTML` não auditado;
4. **Webhooks Criptográficos:** validar assinatura HMAC-SHA256 com `crypto.timingSafeEqual` + janela anti-replay;
5. **Uploads & Parsers Seguros:** conferir *magic bytes*, limitar descompressão (anti-ZIP-bomb) e evitar `new RegExp(...)` com input não sanitizado (anti-ReDoS);
6. ***Zero-Slop-Squatting*:** preferir APIs nativas (`node:crypto`, `node:zlib`, Web APIs) antes de instalar pacotes externos;
7. **Identidade & Sessão Moderna (NIST 800-63B):** delegar auth a provedor/biblioteca auditada com suporte a MFA (TOTP ou Passkeys/WebAuthn vinculadas ao domínio), *Refresh Token Rotation* com detecção de reuso e cookies `HttpOnly; Secure; SameSite`;
8. **Contenção Pós-Login (OWASP API4):** aplicar Rate Limit e limite de concorrência chaveados por **`userId` / tenant** (nunca apenas por IP), cotas/tetos em lotes/uploads/IA, `statement_timeout` no banco e *Step-Up Auth* (`AAL2`) em ações sensíveis ou destrutivas.
*(Para auditoria profunda, Threat Model STRIDE e geração de `security-manifest.json`, invoque `repo-security` se estiver instalada.)*

---

## 3. Referência Profunda (Carregamento Sob Demanda)

- Para consultar a justificativa completa dos 5 Pilares, Deep Modules e critérios de ADR, leia [`references/clean-architecture-pillars.md`](./references/clean-architecture-pillars.md) apenas quando precisar planejar ou refatorar uma arquitetura complexa.
- **Fresh-Eyes Diff Review (100% Opt-In — Alto Custo de Tokens):** somente quando o usuário pedir explicitamente uma revisão independente do `git diff` antes de PR/release, carregue [`references/fresh-eyes-review.md`](./references/fresh-eyes-review.md) (nunca execute automaticamente).
- Prefira entregas incrementais em **fatias verticais verificáveis (*Tracer Bullets*)** acompanhadas de testes comportamentais automatizados nas fronteiras públicas.
- Caso a skill **`repo-builder`** esteja instalada, anote os elementos criados com as tags `@arch:*` (`@arch:status pending` ou `modified`).
