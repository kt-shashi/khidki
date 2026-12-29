import js from '@eslint/js';
import nextPlugin from '@next/eslint-plugin-next';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/**
 * Dependencies point inwards: apps -> db/sources -> core.
 * These rules fail the build when an import goes the other way.
 */
const forbid = (files, packages, reason) => ({
  files,
  rules: {
    'no-restricted-imports': [
      'error',
      { patterns: [{ group: packages.flatMap((name) => [name, `${name}/*`]), message: reason }] },
    ],
  },
});

export default tseslint.config(
  { ignores: ['**/node_modules/**', '**/.next/**', '**/coverage/**', '**/next-env.d.ts'] },

  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      globals: globals.node,
      parserOptions: {
        projectService: { allowDefaultProject: ['*.js', '*.ts', 'apps/web/*.mjs'] },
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

  // The command-line worker talks to people through the terminal.
  { files: ['apps/ingest/src/**'], rules: { 'no-console': 'off' } },

  {
    files: ['apps/web/**/*.{ts,tsx}'],
    plugins: { '@next/next': nextPlugin, 'react-hooks': reactHooks },
    languageOptions: { globals: globals.browser },
    settings: { next: { rootDir: 'apps/web' } },
    rules: {
      ...nextPlugin.configs.recommended.rules,
      ...nextPlugin.configs['core-web-vitals'].rules,
      ...reactHooks.configs.recommended.rules,
    },
  },

  forbid(
    ['packages/core/**'],
    ['@khidki/db', '@khidki/sources', '@khidki/ingest', '@khidki/web'],
    'core holds pure domain rules and depends on no other package.',
  ),
  forbid(
    ['packages/db/**'],
    ['@khidki/sources', '@khidki/ingest', '@khidki/web'],
    'db may only depend on core.',
  ),
  forbid(
    ['packages/sources/**'],
    ['@khidki/db', '@khidki/ingest', '@khidki/web'],
    'sources may only depend on core.',
  ),
  forbid(
    ['apps/web/**'],
    ['@khidki/sources', '@khidki/ingest'],
    'The site only reads the database. It never contacts a job source.',
  ),
);
