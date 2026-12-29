import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

const config: NextConfig = {
  // The workspace packages ship TypeScript, so the bundler has to see the whole repository.
  turbopack: { root },
  typedRoutes: true,
  poweredByHeader: false,
  // Keep the dev server from writing instruction files into the repository.
  agentRules: false,
  experimental: { agentUpgrade: false },
  headers: () =>
    Promise.resolve([
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          // Employers see that a visitor came from this site, but not what was searched.
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ]),
};

export default config;
