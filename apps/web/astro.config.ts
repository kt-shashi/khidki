import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import preact from '@astrojs/preact';
import { LIVE_CHECK_ORIGINS } from '@khidki/core';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import { squeeze } from './src/build/squeeze.ts';

const file = (path: string) => fileURLToPath(new URL(path, import.meta.url));

// The worker and the site share one .env at the repository root.
if (existsSync(file('../../.env'))) process.loadEnvFile(file('../../.env'));

// On GitHub Pages a project's site sits in a folder: https://someone.github.io/khidki
const address = new URL(process.env['SITE_URL'] || 'http://localhost:3000');

const firstPaint = squeeze(readFileSync(file('src/browser/first-paint.js'), 'utf8'));
const firstPaintHash = createHash('sha256').update(firstPaint).digest('base64');

export default defineConfig({
  site: address.origin,
  base: address.pathname,
  trailingSlash: 'always',
  server: { port: 3000 },
  integrations: [preact()],
  // Most of a build is spent writing thousands of small files, so write several at once.
  build: { concurrency: 8 },
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  devToolbar: { enabled: false },
  security: {
    // Pages cannot send headers, so the rules travel inside each page. Text from
    // job feeds is escaped anyway. This is the second lock on that door.
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        // A job's page asks its hiring system whether the job is still open.
        `connect-src 'self' ${LIVE_CHECK_ORIGINS.join(' ')}`,
        "object-src 'none'",
        "base-uri 'none'",
        "form-action 'self'",
      ],
      scriptDirective: { hashes: [`sha256-${firstPaintHash}`] },
    },
  },
  vite: {
    plugins: [tailwindcss()],
    // Keep small files as files. Tucked into the stylesheet, the policy above would block them.
    build: { assetsInlineLimit: 0 },
  },
});
