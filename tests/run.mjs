import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const mainId = 'icqdmzndjmxffnlciijs';
const envUrls = ['TEST_SUPABASE_URL', 'SUPABASE_URL', 'DATABASE_URL', 'POSTGRES_URL'];
for (const name of envUrls) {
  const value = process.env[name];
  if (value && (value.includes(mainId) || !/^(https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?(?:\/|$)|postgres(?:ql)?:\/\/(?:[^@/]+@)?(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?(?:\/|$))/.test(value))) {
    console.error(`PRE-FLIGHT FAIL: ${name} is not an isolated loopback target.`);
    process.exit(1);
  }
}
for (const page of ['board', 'calculator', 'dispatch', 'vendors', 'account']) {
  const source = readFileSync(resolve(root, page, 'index.html'), 'utf8');
  if (source.includes(mainId) || !source.includes("from '../config.js'")) {
    console.error(`PRE-FLIGHT FAIL: ${page} bypasses shared configuration or embeds main project ID.`);
    process.exit(1);
  }
}
console.log('PRE-FLIGHT PASS: no test target or data page points directly at main Supabase.');
// Data engines are in-memory SQLite/PostgreSQL; browser requests are loopback/mock only.
// Browser processes and PGlite instances compete for a standard runner's CPU/RAM.
// Run files sequentially; retain individual test deadlines and every assertion.
const result = spawnSync(process.execPath, ['--test', '--test-concurrency=1', '--test-reporter=tap',
  'tests/agent-entry.test.mjs', 'tests/factory-readonly.test.mjs', 'tests/factory-scoped.test.mjs', 'tests/heat-grind-classification.test.mjs', 'tests/heat-grind-preview-browser.test.mjs', 'tests/vendor-visibility.test.mjs', 'tests/vendor-visibility-db.test.mjs', 'tests/price-import-preview.test.mjs', 'tests/vendor-import.test.mjs', 'tests/taipei-period.test.mjs', 'tests/weekend-browser.test.mjs', 'tests/longevity/money.test.mjs', 'tests/longevity/high-risk.test.mjs', 'tests/longevity/guards.test.mjs', 'tests/release/structure.test.mjs', 'tests/recovery/integrity.test.mjs', 'tests/volume/edge-pagination.test.mjs', 'tests/volume/pagination.test.mjs', 'tests/upgrade.test.mjs', 'tests/rebuild.test.mjs', 'tests/storage-probe.test.mjs', 'tests/config.test.mjs', 'tests/cloud-config.test.mjs', 'tests/migration-inventory.test.mjs', 'tests/postgres-migration.test.mjs', 'tests/edge-function.test.mjs', 'tests/product-photo-edge.test.mjs', 'tests/product-photo-pending.test.mjs', 'tests/shipment-photo-pending.test.mjs', 'tests/pricing.test.mjs', 'tests/data.test.mjs', 'tests/smoke.test.mjs', 'tests/browser.test.mjs', 'tests/ui-acceptance.test.mjs', 'tests/mobile-layout.test.mjs'],
  { cwd: root, encoding: 'utf8', env: { ...process.env, TEST_MODE: 'offline' } });
process.stdout.write(result.stdout || '');
process.stderr.write(result.stderr || '');
const count = name => Number(result.stdout?.match(new RegExp(`^# ${name} (\\d+)$`, 'm'))?.[1] ?? NaN);
const total = count('tests'), passed = count('pass'), failed = count('fail'), skipped = count('skipped');
if (result.status !== 0 || !Number.isFinite(total) || total === 0 || failed !== 0 || skipped !== 0 || passed !== total) {
  console.error(`TEST RUN FAIL: passed=${passed}, failed=${failed}, skipped=${skipped}, total=${total}, exit=${result.status}`);
  process.exit(1);
}
console.log(`TEST RUN PASS: passed=${passed}, failed=${failed}, skipped=${skipped}; main Supabase connections=0 (offline suite).`);
