# Fresh-Eyes Diff Review (Protocolo 100% Opt-In — Alto Consumo de Tokens)

> **Aviso de Economia de Tokens:** Este protocolo dispara um **subagente isolado read-only** para revisar o `git diff` sem o viés de confirmação da sessão principal. Ele consome **3.000 a 15.000+ tokens** dependendo do tamanho do diff — **NUNCA execute automaticamente**. Execute apenas quando o desenvolvedor pedir explicitamente (ex.: antes de um PR grande ou release crítica).

---

## Quando Vale a Pena Usar
- Mudanças em regras financeiras, autenticação, permissões multi-tenant, pagamentos ou webhooks;
- PRs com 5+ arquivos alterados onde um bug sutil de lógica (*race condition*, `null`, fuso horário, conversão FX) pode passar despercebido por linters estáticos.

---

## Como Executar (3 Passos)

1. **Rodar primeiro os scripts determinísticos (0 tokens):**
   ```bash
   node "<skill>/repo-architect/scripts/check_arch_rules.cjs" "<repo>" --changed --slop
   node "<skill>/repo-security/scripts/check_security.cjs" "<repo>" --changed # opcional
   ```
   Corrija antes qualquer erro estático para não gastar tokens do revisor com problemas mecânicos.

2. **Despachar Subagente Read-Only Limpo (Sem Histórico da Conversa):**
   Passe **apenas**:
   - A saída de `git diff` (staged + unstaged);
   - O conteúdo de `.arch-fitness.json` e `.arch-security.json` (se existirem);
   - O prompt cirúrgico abaixo:
     > *"Você é um revisor independente (Fresh Eyes). Você NÃO escreveu este código. Analise estritamente o `git diff` abaixo procurando APENAS problemas reais de alta severidade: (1) bugs de lógica, edge cases de null/undefined/concorrência/moeda/fuso, (2) quebras de autorização/segurança, (3) regressões silenciosas em contratos públicos. Ignore estilo e preferências cosméticas. Retorne no máximo 5 achados priorizados (P0–P2) com arquivo, linha e correção mínima — ou diga 'LGTM' se estiver sólido."*

3. **Decisão Humana:**
   Apresente o parecer do subagente ao desenvolvedor e aplique correções somente após confirmação.
