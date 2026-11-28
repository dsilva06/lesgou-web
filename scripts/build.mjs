import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const publicFiles = [
  'index.html', 'styles.css', 'script.js', 'guides-preview.js', 'guides-section.css',
  'waitlist-counter.mjs', 'favicon.svg', 'robots.txt', 'sitemap.xml', 'llms.txt',
  'assets', 'lista-de-espera',
];

export async function buildSite({ env = process.env, outDir = join(root, 'dist') } = {}) {
  const url = env.SUPABASE_URL?.trim();
  const publishableKey = env.SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url) throw new Error('Set SUPABASE_URL in the Vercel project environment.');
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.search || parsed.hash || !['', '/'].includes(parsed.pathname)) {
    throw new Error('SUPABASE_URL must be the HTTPS origin of the Supabase project.');
  }
  if (!publishableKey?.startsWith('sb_publishable_')) {
    throw new Error('SUPABASE_PUBLISHABLE_KEY must be a publishable key. Server secrets cannot be used in browser configuration.');
  }
  if (resolve(outDir) === root) throw new Error('Build output must be separate from the source directory.');

  // Publish only web assets; exclude tests, SQL, Edge Function source, and old QA pages.
  await rm(outDir, { recursive: true, force: true });
  await mkdir(outDir, { recursive: true });
  for (const path of publicFiles) await cp(join(root, path), join(outDir, path), { recursive: true });
  const config = { url: parsed.origin, anonKey: publishableKey };
  await writeFile(join(outDir, 'config.js'), '// Generated from Vercel environment variables. Public browser settings only.\nwindow.LESGOU_SUPABASE = ' + JSON.stringify(config, null, 2) + ';\n');
  return { outputDirectory: outDir };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await buildSite();
  console.log('Built the Lesgou site with the configured Supabase connection.');
}
