import test from 'node:test';
import assert from 'node:assert/strict';
import { access, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { buildSite } from '../scripts/build.mjs';

const env = { SUPABASE_URL: 'https://project.supabase.co/', SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_build_test' };

test('the published site uses the configured public credentials and preserves both forms', async t => {
  const temporary = await mkdtemp(join(tmpdir(), 'lesgou-build-'));
  t.after(() => rm(temporary, { recursive: true, force: true }));
  const outDir = join(temporary, 'dist');
  await buildSite({ env, outDir });
  const browser = { window: {} };
  runInNewContext(await readFile(join(outDir, 'config.js'), 'utf8'), browser);
  assert.equal(browser.window.LESGOU_SUPABASE.url, 'https://project.supabase.co');
  assert.equal(browser.window.LESGOU_SUPABASE.anonKey, env.SUPABASE_PUBLISHABLE_KEY);
  for (const path of ['index.html', 'lista-de-espera/index.html', 'script.js', 'styles.css', 'waitlist-counter.mjs']) {
    assert.deepEqual(await readFile(join(outDir, path)), await readFile(new URL('../' + path, import.meta.url)));
  }
  for (const path of ['assets/lesgou-logo.png', 'assets/morrocoy.webp', 'favicon.svg', 'robots.txt', 'sitemap.xml', 'llms.txt']) await access(join(outDir, path));
  for (const path of ['supabase', 'tests', 'scripts', 'PRODUCT.md']) await assert.rejects(access(join(outDir, path)));
});

test('a build rejects missing settings, non-HTTPS URLs, and private keys before changing output', async t => {
  const temporary = await mkdtemp(join(tmpdir(), 'lesgou-build-invalid-'));
  t.after(() => rm(temporary, { recursive: true, force: true }));
  const outDir = join(temporary, 'dist');
  await mkdir(outDir); await writeFile(join(outDir, 'existing.txt'), 'keep');
  for (const invalid of [
    {},
    { ...env, SUPABASE_URL: 'http://project.supabase.co' },
    { ...env, SUPABASE_URL: 'https://user:password@project.supabase.co' },
    { ...env, SUPABASE_PUBLISHABLE_KEY: 'sb_secret_must_never_reach_the_browser' },
    { ...env, SUPABASE_PUBLISHABLE_KEY: 'eyJ.service_role' },
  ]) await assert.rejects(buildSite({ env: invalid, outDir }));
  assert.equal(await readFile(join(outDir, 'existing.txt'), 'utf8'), 'keep');
});

test('preview fixtures are removed from the deployment output', async t => {
  const temporary = await mkdtemp(join(tmpdir(), 'lesgou-build-clean-'));
  t.after(() => rm(temporary, { recursive: true, force: true }));
  const outDir = join(temporary, 'dist');
  await mkdir(outDir); await writeFile(join(outDir, 'waitlist-qa.html'), 'simulated signup');
  await buildSite({ env, outDir });
  await assert.rejects(access(join(outDir, 'waitlist-qa.html')));
});
