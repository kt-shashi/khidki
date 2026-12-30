import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/**
 * Dependencies point inwards: apps -> db/search/sources -> core.
 * These rules fail the build when an import goes the other way.
 */
const forbid = (files, packages, reason, { exactly = [] } = {}) => ({
  files,
  rules: {
    'no-restricted-imports': [
      'error',
      {
        paths: exactly.map((name) => ({ name, message: reason })),
        patterns: [{ group: packages.flatMap((name) => [name, `${name}/*`]), message: reason }],
      },
    ],
  },
});

/** What a visitor's browser cannot run, or should not have to download. */
const NOT_FOR_BROWSERS = ['node:*', 'zod', 'entities', 'htmlparser2'];

export default tseslint.config(
  { ignores: ['**/node_modules/**', '**/dist/**', '**/.astro/**', '**/coverage/**'] },

  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      globals: globals.node,
      parserOptions: {
        projectService: { allowDefaultProject: ['*.js', '*.ts'] },
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'no-console': 'error',
    },
  },
  { files: ['**/*.js', '**/*.mjs'], ...tseslint.configs.disableTypeChecked },

  // Command-line tools talk to people through the terminal.
  {
    files: ['apps/ingest/src/**', 'apps/web/scripts/**', 'apps/api/src/cli.ts'],
    rules: { 'no-console': 'off' },
  },

  // Copied into pages as it is, so it has to suit browsers of any age.
  {
    files: ['apps/web/src/browser/first-paint.js'],
    languageOptions: { globals: globals.browser },
  },

  {
    files: ['apps/web/**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks },
    languageOptions: { globals: globals.browser },
    rules: reactHooks.configs.recommended.rules,
  },

  forbid(
    ['packages/core/**'],
    ['@khidki/db', '@khidki/search', '@khidki/sources', '@khidki/ingest', '@khidki/web'],
    'core holds pure domain rules and depends on no other package.',
  ),
  forbid(
    ['browser.ts', 'vocabulary.ts', 'roles.ts', 'location/cities.ts', 'text/slug.ts'].map(
      (file) => `packages/core/src/${file}`,
    ),
    ['@khidki/*', ...NOT_FOR_BROWSERS],
    'This part of core also runs in the browser, so it holds plain data and look-ups only.',
  ),
  forbid(
    ['packages/search/**'],
    ['@khidki/db', '@khidki/sources', '@khidki/ingest', '@khidki/web', ...NOT_FOR_BROWSERS],
    'search runs in the browser and may only depend on @khidki/core/browser.',
    { exactly: ['@khidki/core'] },
  ),
  forbid(
    ['packages/db/**'],
    ['@khidki/search', '@khidki/sources', '@khidki/ingest', '@khidki/web'],
    'db may only depend on core.',
  ),
  forbid(
    ['packages/sources/**'],
    ['@khidki/db', '@khidki/search', '@khidki/ingest', '@khidki/web'],
    'sources may only depend on core.',
  ),
  forbid(
    ['apps/api/**'],
    ['@khidki/db', '@khidki/sources', '@khidki/ingest', '@khidki/web'],
    'The API reads the public site, like anyone else. It has no database and reads no feeds.',
  ),
  forbid(
    ['apps/web/**'],
    ['@khidki/sources', '@khidki/ingest'],
    'The site only reads the database. It never contacts a job source.',
  ),
  {
    ...forbid(
      ['browser', 'components', 'features', 'lib'].map((folder) => `apps/web/src/${folder}/**`),
      ['@khidki/db', '@khidki/sources', '@khidki/ingest', '@/build', ...NOT_FOR_BROWSERS],
      'This also runs in the browser. Only pages, layouts and build may touch the database or the settings.',
      { exactly: ['@khidki/core'] },
    ),
    ignores: ['**/*.test.ts'],
  },
);
