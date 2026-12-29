#!/usr/bin/env node
/**
 * Repo Architect — Dual-Axis Clean Code, Layered Architecture & Fitness Functions CLI Validator (v1.3.0)
 * Evaluates repositories along TWO independent, non-blended axes (inspired by dual-axis review discipline):
 *
 * AXIS 1 — STRUCTURAL HEALTH (Clean Architecture, Deep Modules, SOLID & Project Fitness Functions):
 *   1. Anti-Duplication & Unused UI Components
 *   2. C3 Layer Dependency Direction (no direct DB/ORM queries inside Tier 1 UI Screens)
 *   3. OOP Encapsulation (Private-First) & Shallow Module / Deletion Test
 *   4. Anti-"God File" SRP Check (> 300 lines) & .env.example Contract
 *   5. Relational Database Integrity (*Id / *_id without @relation / REFERENCES)
 *   6. Project Fitness Functions (optional `.arch-fitness.json` at repository root)
 *
 * AXIS 2 — SEMANTIC COMPLIANCE (@arch Tag Fidelity vs. Actual Code):
 *   1. @arch Coverage (exported classes/screens/tables missing @arch tags)
 *   2. @arch:role Drift (declared role contradicts actual code construct)
 *   3. Missing @arch:external on external adapters
 *   4. Unsynced @arch:status (pending / modified tags not yet synced with repo-visualizer)
 */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const IGNORE_DIRS = new Set([
  'node_modules', '.git', '.next', 'dist', 'build', 'out', 'coverage',
  '.arch-visualizer', '.arch-security', '.venv', 'venv', '__pycache__', 'target', 'bin', 'obj',
  '.idea', '.vscode', '.gradle', '.agents', '.gemini', 'skills'
]);

function getGitChangedFiles(absRoot) {
  try {
    const out = execFileSync('git', ['status', '--porcelain'], {
      cwd: absRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore']
    });
    const changed = new Set();
    for (const line of out.split(/\r?\n/)) {
      if (!line.trim()) continue;
      let filePart = line.slice(3).trim();
      if (filePart.includes(' -> ')) filePart = filePart.split(' -> ').pop().trim();
      filePart = filePart.replace(/^"|"$/g, '').replace(/\\/g, '/');
      if (filePart) changed.add(filePart);
    }
    return changed;
  } catch {
    return null;
  }
}

const PROJECT_MANIFESTS = ['package.json', 'pyproject.toml', 'Cargo.toml', 'go.mod', 'pom.xml'];

function hasProjectManifest(absRoot) {
  return PROJECT_MANIFESTS.some((name) => fs.existsSync(path.join(absRoot, name)));
}

function runBootstrapGovernanceChecks(absRoot, files, options, structural) {
  const shouldCheck = Boolean(options.checkBootstrap || (files.length > 0 && hasProjectManifest(absRoot)));
  if (!shouldCheck) return;

  if (!fs.existsSync(path.join(absRoot, '.git'))) {
    structural.push({
      axis: 'structural',
      ruleId: 'missing-git-init',
      pillar: 'Bootstrap Governance (Git)',
      severity: 'WARNING',
      file: '.git',
      line: 1,
      message: "Repositório sem Git inicializado ('.git' ausente). Execute 'git init' no bootstrap (Fatia 1) para habilitar '--changed' e rastreabilidade."
    });
  }

  if (!fs.existsSync(path.join(absRoot, '.arch-fitness.json'))) {
    structural.push({
      axis: 'structural',
      ruleId: 'missing-arch-fitness',
      pillar: 'Bootstrap Governance (.arch-fitness.json)',
      severity: 'WARNING',
      file: '.arch-fitness.json',
      line: 1,
      message: "Projeto sem '.arch-fitness.json' na raiz. Declare as Fitness Functions de fronteira do projeto no bootstrap (Fatia 1)."
    });
  }
}

function loadFitnessConfig(absRoot, structural) {
  const configPath = path.join(absRoot, '.arch-fitness.json');
  if (!fs.existsSync(configPath)) return null;
  try {
    return JSON.parse(fs.readFileSync(configPath, 'utf8'));
  } catch (err) {
    structural.push({
      axis: 'structural',
      pillar: 'Fitness Function (.arch-fitness.json)',
      severity: 'ERROR',
      file: '.arch-fitness.json',
      line: 1,
      message: `JSON inválido em .arch-fitness.json: ${err.message}`
    });
    return null;
  }
}

function runAiSlopChecks(files, structural) {
  const rules = [
    { id: 'slop-empty-catch', re: /\bcatch\s*(?:\([^)]*\))?\s*\{\s*\}/g, msg: 'Bloco catch {} vazio engolindo erro silenciosamente (AI Slop).' },
    { id: 'slop-ts-escape', re: /(:\s*any\b|\bas\s+any\b|@ts-ignore\b|@ts-nocheck\b)/g, msg: 'Escape de tipagem TypeScript (`any` / `@ts-ignore`) detectado (AI Slop).' },
    { id: 'slop-console-log', re: /\bconsole\.log\s*\(/g, msg: '`console.log(...)` esquecido em código de produção (AI Slop).' }
  ];
  for (const file of files) {
    if (!['.ts', '.tsx', '.js', '.jsx'].includes(file.ext)) continue;
    if (/(__tests__|\.test\.|\.spec\.|\.config\.|^scripts\/)/.test(file.rel)) continue;
    let content = '';
    try { content = fs.readFileSync(file.full, 'utf8'); } catch { continue; }
    for (const rule of rules) {
      rule.re.lastIndex = 0;
      let m;
      while ((m = rule.re.exec(content)) !== null) {
        structural.push({
          axis: 'structural',
          ruleId: rule.id,
          pillar: `AI Slop Detector (${rule.id})`,
          severity: 'WARNING',
          file: file.rel,
          line: getLine(content, m.index),
          message: rule.msg
        });
      }
    }
  }
}

function filterIgnoredFindings(items, ignoredList) {
  if (!Array.isArray(ignoredList) || ignoredList.length === 0) return { kept: items, suppressed: 0 };
  let suppressed = 0;
  const kept = items.filter((item) => {
    const matched = ignoredList.some((ig) => {
      if (!ig || !ig.reason) return false;
      const fileOk = !ig.file || String(ig.file).replace(/\\/g, '/') === item.file;
      const ruleOk = !ig.ruleId || item.ruleId === ig.ruleId || (item.pillar || '').includes(ig.ruleId);
      const msgOk = !ig.messageContains || (item.message || '').includes(ig.messageContains);
      return fileOk && ruleOk && msgOk;
    });
    if (matched) suppressed++;
    return !matched;
  });
  return { kept, suppressed };
}

const EXTS = new Set(['.ts', '.tsx', '.js', '.jsx', '.java', '.cs', '.py', '.prisma', '.sql']);

function walk(dir, base = dir, list = []) {
  let entries = [];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch (e) {
    return list;
  }
  for (const entry of entries) {
    if (IGNORE_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    const rel = path.relative(base, full).replace(/\\/g, '/');
    if (entry.isDirectory()) {
      walk(full, base, list);
    } else {
      const ext = path.extname(entry.name).toLowerCase();
      if (EXTS.has(ext)) list.push({ full, rel, ext, name: entry.name });
    }
  }
  return list;
}

function getLine(content, idx) {
  return content.slice(0, idx).split('\n').length;
}

function parseArchTagNear(content, matchIndex) {
  const windowStr = content.slice(Math.max(0, matchIndex - 520), matchIndex);
  const lastBoundary = Math.max(windowStr.lastIndexOf('}'), windowStr.lastIndexOf(';'));
  const commentBlock = lastBoundary >= 0 ? windowStr.slice(lastBoundary + 1) : windowStr;
  if (!/@arch\b/i.test(commentBlock)) return null;

  const arch = {};
  const compactMatch = /@arch\s*\[([^\]]+)\]\s*([^\n*]*)/i.exec(commentBlock);
  if (compactMatch) {
    for (const pair of compactMatch[1].split(',')) {
      const [k, v] = pair.split('=').map(s => s && s.trim());
      if (k && v) arch[k.toLowerCase()] = v.toLowerCase();
    }
    if (compactMatch[2] && compactMatch[2].trim()) arch.desc = compactMatch[2].trim();
  }
  const tagRegex = /@arch:(\w+)\s+([^\n\r*]+)/gi;
  let m;
  while ((m = tagRegex.exec(commentBlock)) !== null) {
    const key = m[1].toLowerCase();
    const val = m[2].trim();
    arch[key] = key === 'role' || key === 'status' ? val.split(/[\s(]/)[0].trim().toLowerCase() : val;
  }
  return Object.keys(arch).length > 0 ? arch : null;
}

function extractBalancedBody(content, openBraceIdx) {
  let depth = 0;
  const maxLen = Math.min(content.length, openBraceIdx + 5000);
  for (let i = openBraceIdx; i < maxLen; i++) {
    if (content[i] === '{') depth++;
    else if (content[i] === '}') {
      depth--;
      if (depth === 0) return content.slice(openBraceIdx + 1, i);
    }
  }
  return content.slice(openBraceIdx + 1, maxLen);
}

function globToRegex(glob) {
  const escaped = glob
    .replace(/[.+^${}()|[\]\\]/g, '\\$&')
    .replace(/\*\*\//g, '__GLOBSTAR_SLASH__')
    .replace(/\*\*/g, '__GLOBSTAR__')
    .replace(/\*/g, '__STAR__')
    .replace(/\?/g, '__QMARK__')
    .replace(/__GLOBSTAR_SLASH__/g, '(?:.*/)?')
    .replace(/__GLOBSTAR__/g, '.*')
    .replace(/__STAR__/g, '[^/]*')
    .replace(/__QMARK__/g, '[^/]');
  return new RegExp(`^${escaped}$`);
}

function runProjectFitnessRules(config, files, structural) {
  if (!config) return 0;
  const rules = Array.isArray(config.rules) ? config.rules : [];
  for (const rule of rules) {
    if (!rule || !rule.id) continue;
    const severity = ['ERROR', 'WARNING', 'INFO'].includes(String(rule.severity || '').toUpperCase())
      ? String(rule.severity).toUpperCase()
      : 'ERROR';
    const includes = Array.isArray(rule.include) && rule.include.length > 0
      ? rule.include.map(globToRegex)
      : null;
    const excludes = Array.isArray(rule.exclude) ? rule.exclude.map(globToRegex) : [];

    let forbiddenRegex = null;
    let requiredRegex = null;
    try {
      if (rule.forbiddenPattern) forbiddenRegex = new RegExp(rule.forbiddenPattern, rule.flags || 'g');
      if (rule.requiredPattern) requiredRegex = new RegExp(rule.requiredPattern, rule.flags || 'm');
    } catch (err) {
      structural.push({
        axis: 'structural',
        pillar: `Fitness Function (${rule.id})`,
        severity: 'ERROR',
        file: '.arch-fitness.json',
        line: 1,
        message: `Regex inválida na regra '${rule.id}': ${err.message}`
      });
      continue;
    }

    for (const file of files) {
      if (includes && !includes.some(rx => rx.test(file.rel))) continue;
      if (excludes.some(rx => rx.test(file.rel))) continue;

      let content = '';
      try { content = fs.readFileSync(file.full, 'utf8'); } catch (e) { continue; }

      if (forbiddenRegex) {
        forbiddenRegex.lastIndex = 0;
        let m;
        while ((m = forbiddenRegex.exec(content)) !== null) {
          structural.push({
            axis: 'structural',
            pillar: `Fitness Function (${rule.id})`,
            severity,
            file: file.rel,
            line: getLine(content, m.index),
            message: rule.message || `Padrão proibido encontrado: '${m[0]}'.`
          });
          if (!forbiddenRegex.global) break;
        }
      }

      if (requiredRegex && !requiredRegex.test(content)) {
        structural.push({
          axis: 'structural',
          pillar: `Fitness Function (${rule.id})`,
          severity,
          file: file.rel,
          line: 1,
          message: rule.message || `Padrão obrigatório ausente (${rule.id}).`
        });
      }
    }
  }

  return rules.length;
}

function auditRepository(repoRoot, options = {}) {
  const absRoot = path.resolve(repoRoot);
  const allFiles = walk(absRoot);
  const changedSet = options.changedOnly ? getGitChangedFiles(absRoot) : null;
  const files = changedSet ? allFiles.filter((f) => changedSet.has(f.rel)) : allFiles;
  const structural = []; // AXIS 1
  const semantic = [];   // AXIS 2
  const declaredComponents = new Map();
  const fitnessConfig = loadFitnessConfig(absRoot, structural);

  for (const file of files) {
    let content = '';
    try {
      content = fs.readFileSync(file.full, 'utf8');
    } catch (e) {
      continue;
    }
    const lines = content.split('\n');

    // AXIS 1 — PILAR 4: Anti-"God File" SRP Check (> 300 lines)
    if (lines.length > 300 && !['.prisma', '.sql'].includes(file.ext)) {
      structural.push({
        axis: 'structural',
        pillar: 'Pilar 4 (Anti-God File / SRP)',
        severity: 'WARNING',
        file: file.rel,
        line: 1,
        message: `Arquivo possui ${lines.length} linhas (> 300). Divida em módulos profundos e coesos.`
      });
    }

    // AXIS 2 — Unsynced @arch:status tags
    const pendingMatches = content.match(/@arch:status\s+(pending|modified)\b|@arch\s*\[[^\]]*\bstatus\s*=\s*(pending|modified)\b/gi);
    if (pendingMatches && pendingMatches.length > 0) {
      semantic.push({
        axis: 'semantic',
        pillar: 'Sincronização Incremental (@arch:status)',
        severity: 'INFO',
        file: file.rel,
        line: 1,
        message: `${pendingMatches.length} tag(s) com status 'pending'/'modified' aguardando sincronização no repo-visualizer.`
      });
    }

    // AXIS 1 & 2 — Database Relational Integrity (.prisma)
    if (file.ext === '.prisma') {
      const modelRegex = /model\s+(\w+)\s*\{([\s\S]*?)\}/g;
      let m;
      while ((m = modelRegex.exec(content)) !== null) {
        const modelName = m[1];
        const body = m[2];
        const line = getLine(content, m.index);
        const archTag = parseArchTagNear(content, m.index);

        if (!archTag) {
          semantic.push({
            axis: 'semantic',
            pillar: 'Cobertura @arch (repo-builder)',
            severity: 'INFO',
            file: file.rel,
            line,
            message: `Model Prisma '${modelName}' não possui anotação '/// @arch:*' acima da declaração.`
          });
        } else if (archTag.role && archTag.role !== 'table' && archTag.role !== 'entity') {
          semantic.push({
            axis: 'semantic',
            pillar: 'Drift @arch:role vs Código',
            severity: 'WARNING',
            file: file.rel,
            line,
            message: `Model Prisma '${modelName}' declarou '@arch:role ${archTag.role}', mas deveria ser 'table'.`
          });
        }

        for (const raw of body.split('\n')) {
          const l = raw.trim();
          if (!l || l.startsWith('//') || l.startsWith('@@')) continue;
          const colMatch = /^(\w+Id)\s+(String|Int)\b(.*)$/.exec(l);
          if (colMatch) {
            const fkCol = colMatch[1];
            const hasRelation = body.includes(`fields: [${fkCol}]`) || body.includes(`@relation`);
            if (!hasRelation) {
              structural.push({
                axis: 'structural',
                pillar: 'Pilar 5 (Integridade Relacional DER)',
                severity: 'WARNING',
                file: file.rel,
                line,
                message: `Model '${modelName}' possui coluna '${fkCol}' sem vínculo '@relation' explícito.`
              });
            }
          }
        }
      }
      continue;
    }

    const isScreen = /(^|\/)(pages|app|screens|views)\//i.test(file.rel) || /(Page|Screen|View)\.(tsx|jsx|ts|js)$/i.test(file.name);
    const isComponentDir = /(^|\/)(components|ui|widgets|shared)\//i.test(file.rel);

    // AXIS 1 — PILAR 2: Layer Direction Check (Tier 1 Screen directly calling DB)
    if (isScreen) {
      const dbCallMatch = /\b(prisma\.\w+\.(find\w*|create\w*|update\w*|delete\w*|upsert\w*)|db\.(select|insert|update|delete)|SELECT\s+\*\s+FROM)\b/i.exec(content);
      if (dbCallMatch) {
        structural.push({
          axis: 'structural',
          pillar: 'Pilar 2 (Direção de Camadas C3)',
          severity: 'ERROR',
          file: file.rel,
          line: getLine(content, dbCallMatch.index),
          message: `Violação de Camada: A Tela '${file.name}' (Tier 1) acessa o Banco de Dados diretamente ('${dbCallMatch[0]}'). Encapsule em um Domain Service (Tier 3).`
        });
      }
    }

    // AXIS 1 & 2 — Classes, Interfaces, Encapsulation & Deep Modules (Ousterhout Deletion Test)
    const oopRegex = /(?:export\s+)?(?:default\s+)?(abstract\s+class|class|interface)\s+(\w+)([^{]*)\{/g;
    let cm;
    while ((cm = oopRegex.exec(content)) !== null) {
      const kind = cm[1].replace(/\s+/g, ' ');
      const className = cm[2];
      const headerClause = cm[3] || '';
      const line = getLine(content, cm.index);
      const body = extractBalancedBody(content, cm.index + cm[0].length - 1);
      const archTag = parseArchTagNear(content, cm.index);

      // AXIS 2 — Semantic @arch checks
      if (!archTag) {
        semantic.push({
          axis: 'semantic',
          pillar: 'Cobertura @arch (repo-builder)',
          severity: 'INFO',
          file: file.rel,
          line,
          message: `${kind} '${className}' não possui bloco '@arch:*' (perda de economia de tokens).`
        });
      } else {
        if (kind === 'interface' && archTag.role && archTag.role !== 'interface' && archTag.role !== 'contract') {
          semantic.push({
            axis: 'semantic',
            pillar: 'Drift @arch:role vs Código',
            severity: 'WARNING',
            file: file.rel,
            line,
            message: `Interface '${className}' está anotada como '@arch:role ${archTag.role}' em vez de 'interface'.`
          });
        }
        if (kind === 'class' && archTag.role === 'interface') {
          semantic.push({
            axis: 'semantic',
            pillar: 'Drift @arch:role vs Código',
            severity: 'WARNING',
            file: file.rel,
            line,
            message: `Classe concreta '${className}' foi anotada incorretamente como '@arch:role interface'.`
          });
        }
        if ((archTag.role === 'adapter' || /(stripe|sendgrid|openai|aws|gateway)/i.test(className)) && kind === 'class' && !archTag.external) {
          semantic.push({
            axis: 'semantic',
            pillar: 'Sistema Externo Oculto (@arch:external)',
            severity: 'WARNING',
            file: file.rel,
            line,
            message: `O adaptador '${className}' parece integrar um serviço externo, mas não declara '@arch:external' para aparecer no C4 C1/C2.`
          });
        }
      }

      if (kind !== 'class') continue;

      const publicFields = [];
      const encapsulatedFields = [];
      const methods = [];

      for (const rawLine of body.split('\n')) {
        const l = rawLine.trim();
        if (!l || l.startsWith('//') || l.startsWith('*')) continue;
        const pubF = /^public\s+(?:readonly\s+)?(\w+)\s*[?:]?\s*:\s*[\w<>[\]|?]+/.exec(l);
        if (pubF && !l.includes('(')) publicFields.push(pubF[1]);
        const privF = /^(private|protected)\s+(?:readonly\s+)?(\w+)\s*[?:]?\s*:\s*[\w<>[\]|?]+/.exec(l);
        if (privF && !l.includes('(')) encapsulatedFields.push(privF[2]);
        const meth = /^(?:public|private|protected)?\s*(?:async\s+)?(\w+)\s*\([^)]*\)\s*(?::|\{)/.exec(l);
        if (meth && !['if', 'for', 'while', 'switch', 'catch', 'constructor'].includes(meth[1])) {
          methods.push(meth[1]);
        }
      }

      // PILAR 3A: Encapsulation check
      if (publicFields.length >= 3) {
        structural.push({
          axis: 'structural',
          pillar: 'Pilar 3 (Encapsulamento OOP & SOLID)',
          severity: 'WARNING',
          file: file.rel,
          line,
          message: `A classe '${className}' expõe ${publicFields.length} atributos públicos (${publicFields.join(', ')}). Use 'private' ou 'protected'.`
        });
      }

      // PILAR 3B: Deep Modules / Shallow Module Deletion Test (John Ousterhout)
      const nonEmptyBodyLines = body.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('//') && !l.startsWith('*'));
      const isPassThroughWrapper = !headerClause.includes('implements') && encapsulatedFields.length === 0 && methods.length <= 1 && nonEmptyBodyLines.length <= 5;
      if (isPassThroughWrapper) {
        structural.push({
          axis: 'structural',
          pillar: 'Pilar 3 (Deep Modules / Teste de Deleção)',
          severity: 'INFO',
          file: file.rel,
          line,
          message: `A classe '${className}' parece um Módulo Raso (sem estado encapsulado e <= 1 método trivial). Aplique o Teste de Deleção (Ousterhout).`
        });
      }
    }

    // PILAR 1 & AXIS 2: Track UI Screens & Components
    if ((isComponentDir || isScreen) && (file.ext === '.tsx' || file.ext === '.jsx')) {
      const fnRegex = /export\s+(?:function|const)\s+([A-Z]\w+)/g;
      let fm;
      while ((fm = fnRegex.exec(content)) !== null) {
        const compName = fm[1];
        const line = getLine(content, fm.index);
        const archTag = parseArchTagNear(content, fm.index);

        if (!archTag) {
          semantic.push({
            axis: 'semantic',
            pillar: 'Cobertura @arch (repo-builder)',
            severity: 'INFO',
            file: file.rel,
            line,
            message: `Componente/Tela '<${compName} />' não possui anotação '@arch:*'.`
          });
        } else if (isScreen && archTag.role && archTag.role !== 'screen') {
          semantic.push({
            axis: 'semantic',
            pillar: 'Drift @arch:role vs Código',
            severity: 'WARNING',
            file: file.rel,
            line,
            message: `'${compName}' está em diretório de Telas (${file.rel}), mas foi anotado como '@arch:role ${archTag.role}'.`
          });
        }

        if (isComponentDir) {
          declaredComponents.set(compName, { file: file.rel, line, usedCount: 0 });
        }
      }
    }
  }

  // Count JSX usage across all files for Pillar 1 (skipped in --changed mode to avoid false positives)
  if (!changedSet) {
    for (const file of allFiles) {
      if (!['.tsx', '.jsx'].includes(file.ext)) continue;
      let content = '';
      try { content = fs.readFileSync(file.full, 'utf8'); } catch (e) { continue; }
      for (const [compName, info] of declaredComponents.entries()) {
        const usageRegex = new RegExp(`<${compName}\\b`, 'g');
        const matches = content.match(usageRegex);
        if (matches) info.usedCount += matches.length;
      }
    }

    for (const [compName, info] of declaredComponents.entries()) {
      if (info.usedCount === 0) {
        structural.push({
          axis: 'structural',
          pillar: 'Pilar 1 (Check-Before-Create / Reuso UI)',
          severity: 'INFO',
          file: info.file,
          line: info.line,
          message: `O componente UI '<${compName} />' não está sendo reutilizado em nenhuma tela.`
        });
      }
    }
  }

  // ENV CONTRACT AUDIT (Single Source of Truth + Sync com .env.example)
  const IGNORED_ENV_VARS = new Set(['NODE_ENV', 'PORT', 'PWD', 'HOME', 'CI', 'VERCEL', 'NEXT_RUNTIME']);
  const envExamplePath = path.join(absRoot, '.env.example');
  const declaredEnvVars = new Set();
  const hasEnvExample = fs.existsSync(envExamplePath);
  if (hasEnvExample) {
    try {
      const envRaw = fs.readFileSync(envExamplePath, 'utf8');
      for (const line of envRaw.split(/\r?\n/)) {
        const m = /^\s*([A-Z][A-Z0-9_]+)\s*=/.exec(line);
        if (m) declaredEnvVars.add(m[1]);
      }
    } catch (e) {}
  }

  const envUsageMap = new Map(); // varName -> Array<{ file, line }>
  for (const file of files) {
    if (!['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs'].includes(file.ext)) continue;
    if (/(\.test\.|\.spec\.|\.config\.|^scripts\/)/.test(file.rel)) continue;
    let content = '';
    try { content = fs.readFileSync(file.full, 'utf8'); } catch (e) { continue; }

    const envRegex = /\bprocess\.env\.([A-Z][A-Z0-9_]+)\b/g;
    let em;
    while ((em = envRegex.exec(content)) !== null) {
      const varName = em[1];
      if (IGNORED_ENV_VARS.has(varName)) continue;
      const line = getLine(content, em.index);
      const list = envUsageMap.get(varName) || [];
      if (!list.some(item => item.file === file.rel)) {
        list.push({ file: file.rel, line });
      }
      envUsageMap.set(varName, list);

      if (hasEnvExample && !declaredEnvVars.has(varName)) {
        structural.push({
          axis: 'structural',
          pillar: 'Pilar 4 (Contrato .env.example)',
          severity: 'WARNING',
          file: file.rel,
          line,
          message: `Variável 'process.env.${varName}' usada no código não está documentada em '.env.example'.`
        });
      }
    }
  }

  for (const [varName, usages] of envUsageMap.entries()) {
    const nonCentralUsages = usages.filter(u => !/(^|\/)(env|config)\.(ts|js|mjs|cjs)$/.test(u.file));
    if (usages.length >= 2 && nonCentralUsages.length > 0) {
      structural.push({
        axis: 'structural',
        pillar: 'Pilar 1 (Single Source of Truth — Env)',
        severity: 'WARNING',
        file: nonCentralUsages[0].file,
        line: nonCentralUsages[0].line,
        message: `'process.env.${varName}' está espalhada em ${usages.length} arquivos (${usages.map(u => u.file).join(', ')}). Centralize em um módulo único (ex.: src/lib/env.ts).`
      });
    }
  }

  // BOOTSTRAP GOVERNANCE (.git + .arch-fitness.json) & PROJECT FITNESS FUNCTIONS
  runBootstrapGovernanceChecks(absRoot, allFiles, options, structural);
  const fitnessRuleCount = runProjectFitnessRules(fitnessConfig, files, structural);
  const slopEnabled = Boolean(options.slop || (fitnessConfig && fitnessConfig.slopCheck === true));
  if (slopEnabled) {
    runAiSlopChecks(files, structural);
  }

  const ignoredList = fitnessConfig && fitnessConfig.ignoredFindings;
  const fStruct = filterIgnoredFindings(structural, ignoredList);
  const fSem = filterIgnoredFindings(semantic, ignoredList);

  return {
    absRoot,
    totalFiles: files.length,
    changedOnly: Boolean(changedSet),
    slopEnabled,
    fitnessRuleCount,
    suppressedCount: fStruct.suppressed + fSem.suppressed,
    axes: {
      structural: fStruct.kept,
      semantic: fSem.kept
    },
    violations: [...fStruct.kept, ...fSem.kept]
  };
}

function printAxis(title, items, verbose) {
  const errs = items.filter(i => i.severity === 'ERROR').length;
  const warns = items.filter(i => i.severity === 'WARNING').length;
  const infos = items.filter(i => i.severity === 'INFO').length;
  const visible = verbose ? items : items.filter(i => i.severity !== 'INFO');
  console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
  console.log(`${title}`);
  console.log(`Placar Isolado: ${errs} erro(s) | ${warns} aviso(s) | ${infos} info(s)${!verbose && infos > 0 ? ' (INFO ocultos — use --verbose)' : ''}`);
  console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
  if (visible.length === 0) {
    console.log(`  ✅ Nenhum erro ou aviso neste eixo.\n`);
    return;
  }
  for (const v of visible) {
    const icon = v.severity === 'ERROR' ? '❌' : v.severity === 'WARNING' ? '⚠️' : 'ℹ️';
    console.log(`  ${icon} [${v.severity}] ${v.pillar}`);
    console.log(`     📍 ${v.file}:${v.line} -> ${v.message}\n`);
  }
}

function parseCliArgs(argv) {
  const opts = { target: process.cwd(), json: false, changedOnly: false, slop: false, checkBootstrap: false, verbose: false, failOn: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') opts.json = true;
    else if (a === '--changed') opts.changedOnly = true;
    else if (a === '--slop') opts.slop = true;
    else if (a === '--bootstrap') opts.checkBootstrap = true;
    else if (a === '--verbose') opts.verbose = true;
    else if (a === '--fail-on' && argv[i + 1]) opts.failOn = String(argv[++i]).toLowerCase();
    else if (!a.startsWith('--')) opts.target = a;
  }
  return opts;
}

function main() {
  const opts = parseCliArgs(process.argv.slice(2));
  const result = auditRepository(opts.target, {
    changedOnly: opts.changedOnly,
    slop: opts.slop,
    checkBootstrap: opts.checkBootstrap
  });
  const allViolations = result.violations;
  const errCount = allViolations.filter(v => v.severity === 'ERROR').length;
  const warnCount = allViolations.filter(v => v.severity === 'WARNING').length;

  if (opts.json) {
    const out = opts.verbose
      ? result
      : {
          ...result,
          hiddenInfoCount: allViolations.filter(v => v.severity === 'INFO').length,
          axes: {
            structural: result.axes.structural.filter(v => v.severity !== 'INFO'),
            semantic: result.axes.semantic.filter(v => v.severity !== 'INFO')
          },
          violations: allViolations.filter(v => v.severity !== 'INFO')
        };
    console.log(JSON.stringify(out, null, 2));
  } else {
    console.log(`\n🏛️  [repo-architect v1.5.4] Auditoria de Eixo Duplo (Dual-Axis)`);
    console.log(`📂 Repositório: ${result.absRoot} (${result.totalFiles} arquivo(s)${result.changedOnly ? ' — modo --changed' : ''})`);
    if (result.fitnessRuleCount > 0) {
      console.log(`🛡️  Fitness Functions: ${result.fitnessRuleCount} regra(s) ativa(s) de .arch-fitness.json`);
    }
    if (result.slopEnabled) {
      console.log(`🧹 AI Slop Detector: ATIVO (--slop)`);
    }
    if (result.suppressedCount > 0) {
      console.log(`🔇 Supressões justificadas aplicadas: ${result.suppressedCount}`);
    }
    console.log('');

    printAxis('🏛️  EIXO 1 — SAÚDE ESTRUTURAL (Clean Architecture, Deep Modules & SOLID)', result.axes.structural, opts.verbose);
    printAxis('🏷️  EIXO 2 — ADERÊNCIA SEMÂNTICA (@arch vs. Código Real)', result.axes.semantic, opts.verbose);
  }

  if (opts.failOn === 'error' && errCount > 0) process.exit(1);
  if (opts.failOn === 'warning' && (errCount > 0 || warnCount > 0)) process.exit(1);
}

if (require.main === module) {
  main();
}

module.exports = { auditRepository };
