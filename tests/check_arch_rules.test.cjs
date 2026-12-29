const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { auditRepository } = require('../scripts/check_arch_rules.cjs');

function withTempRepo(setupFn, assertFn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'repo-arch-test-'));
  try {
    setupFn(dir);
    assertFn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test('detects C3 layer violation (Screen querying prisma directly) and .arch-fitness.json violation', () => {
  withTempRepo(
    (dir) => {
      fs.writeFileSync(
        path.join(dir, '.arch-fitness.json'),
        JSON.stringify({
          rules: [
            {
              id: 'no-hardcoded-brl',
              severity: 'ERROR',
              include: ['src/app/**/*.tsx'],
              forbiddenPattern: "formatCents\\([^)]*'BRL'",
              message: 'No hardcoded BRL in UI',
            },
          ],
        })
      );
      const pageDir = path.join(dir, 'src/app');
      fs.mkdirSync(pageDir, { recursive: true });
      fs.writeFileSync(
        path.join(pageDir, 'page.tsx'),
        `import { prisma } from '@/lib/prisma';
         export default async function Page() {
           await prisma.user.findMany();
           return formatCents(100, 'BRL');
         }`
      );
    },
    (dir) => {
      const report = auditRepository(dir);
      const errors = report.axes.structural.filter((i) => i.severity === 'ERROR');
      assert.ok(errors.length >= 2);
      const msgs = errors.map((i) => i.message).join('\n');
      assert.match(msgs, /No hardcoded BRL in UI/);
    }
  );
});

test('passes cleanly with 0 structural errors/warnings on compliant layered code', () => {
  withTempRepo(
    (dir) => {
      const pageDir = path.join(dir, 'src/app');
      fs.mkdirSync(pageDir, { recursive: true });
      fs.writeFileSync(
        path.join(pageDir, 'page.tsx'),
        `/**
          * @arch:status read
          * @arch:container Web App [Next.js]
          * @arch:role screen
          * @arch:tier 1
          * @arch:desc Home screen
          */
         export default function Page() { return null; }`
      );
    },
    (dir) => {
      const report = auditRepository(dir);
      const nonInfo = report.axes.structural.filter((i) => i.severity !== 'INFO');
      assert.equal(nonInfo.length, 0);
    }
  );
});

test('warns when a real project (with package.json) misses .git or .arch-fitness.json, and clears once bootstrapped', () => {
  withTempRepo(
    (dir) => {
      fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'sample-app', version: '1.0.0' }));
      const srcDir = path.join(dir, 'src');
      fs.mkdirSync(srcDir, { recursive: true });
      fs.writeFileSync(path.join(srcDir, 'index.ts'), 'export const ok = 1;\n');
    },
    (dir) => {
      const before = auditRepository(dir);
      const ruleIds = before.axes.structural.map((i) => i.ruleId);
      assert.ok(ruleIds.includes('missing-git-init'));
      assert.ok(ruleIds.includes('missing-arch-fitness'));

      fs.mkdirSync(path.join(dir, '.git'));
      fs.writeFileSync(path.join(dir, '.arch-fitness.json'), JSON.stringify({ rules: [] }));

      const after = auditRepository(dir);
      const afterIds = after.axes.structural.map((i) => i.ruleId);
      assert.ok(!afterIds.includes('missing-git-init'));
      assert.ok(!afterIds.includes('missing-arch-fitness'));
    }
  );
});
